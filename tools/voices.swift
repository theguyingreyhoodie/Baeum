// Baeum's speech helper: Korean audio through AVSpeechSynthesizer, which, unlike `say`, can use the
// Siri voices (such as Siri Voice 1) as well as Yuna (Premium).
//
// Run it with Apple's own `swift` tool, not as a compiled binary: macOS shows the Siri voices only to
// Apple-signed programs, so a binary built from this file finds the other voices but not Siri's.
//
//   swift tools/voices.swift list    prints the Korean voices as JSON and exits
//   swift tools/voices.swift serve   prints {"ready": true, "voices": [...]}, then reads one JSON request
//                                    per line on stdin: {"voice": id, "rate": 0.5, "text": "...", "out": "/x.m4a"}
//                                    and answers each with one line: {"ok": true, "seconds": 1.2} or
//                                    {"ok": false, "error": "..."}
//
// The server (server.py) starts `serve` once and keeps it running.

import AVFoundation
import Foundation

func koreanVoices() -> [AVSpeechSynthesisVoice] {
  AVSpeechSynthesisVoice.speechVoices().filter { $0.language.hasPrefix("ko") }
}

func describe(_ v: AVSpeechSynthesisVoice) -> [String: Any] {
  let gender: String
  switch v.gender {
  case .male: gender = "m"
  case .female: gender = "f"
  default: gender = ""
  }
  return ["id": v.identifier, "name": v.name, "language": v.language, "quality": v.quality.rawValue,
          "gender": gender, "siri": v.identifier.contains(".siri.")]
}

func emit(_ object: [String: Any]) {
  var data = (try? JSONSerialization.data(withJSONObject: object)) ?? Data("{\"ok\":false}".utf8)
  data.append(0x0A)
  FileHandle.standardOutput.write(data)
}

// Says when an utterance is done. The documented end of write() is an empty buffer, but some macOS
// versions never send it, so the delegate's didFinish (and, failing both, a pause in the buffers) ends it.
final class Finish: NSObject, AVSpeechSynthesizerDelegate {
  var done = false
  func speechSynthesizer(_ s: AVSpeechSynthesizer, didFinish u: AVSpeechUtterance) { done = true }
  func speechSynthesizer(_ s: AVSpeechSynthesizer, didCancel u: AVSpeechUtterance) { done = true }
}

let synthesizer = AVSpeechSynthesizer()
let finish = Finish()
synthesizer.delegate = finish

// Renders text to an AAC file (.m4a) from the PCM buffers the synthesizer hands over.
func render(voiceID: String, rate: Float, text: String, out: String) -> [String: Any] {
  guard let voice = koreanVoices().first(where: { $0.identifier == voiceID }) else {
    return ["ok": false, "error": "voice not found: \(voiceID)"]
  }
  let utterance = AVSpeechUtterance(string: text)
  utterance.voice = voice
  utterance.rate = max(AVSpeechUtteranceMinimumSpeechRate, min(AVSpeechUtteranceMaximumSpeechRate, rate))

  let url = URL(fileURLWithPath: out)
  let lock = NSLock()
  var file: AVAudioFile?
  var finished = false
  var failure: String?
  var frames: AVAudioFramePosition = 0
  var sampleRate = 0.0
  var lastBuffer = Date.distantFuture
  finish.done = false

  synthesizer.write(utterance) { buffer in
    lock.lock(); defer { lock.unlock() }
    guard !finished, let pcm = buffer as? AVAudioPCMBuffer else { return }
    if pcm.frameLength == 0 { finished = true; return }
    do {
      if file == nil {
        sampleRate = pcm.format.sampleRate
        let settings: [String: Any] = [AVFormatIDKey: kAudioFormatMPEG4AAC,
                                       AVSampleRateKey: pcm.format.sampleRate,
                                       AVNumberOfChannelsKey: pcm.format.channelCount]
        file = try AVAudioFile(forWriting: url, settings: settings,
                               commonFormat: pcm.format.commonFormat, interleaved: pcm.format.isInterleaved)
      }
      try file?.write(from: pcm)
      frames += AVAudioFramePosition(pcm.frameLength)
      lastBuffer = Date()
    } catch {
      failure = error.localizedDescription
      finished = true
    }
  }

  let deadline = Date().addingTimeInterval(60)
  while Date() < deadline {
    lock.lock()
    if finish.done || (frames > 0 && Date().timeIntervalSince(lastBuffer) > 0.5) { finished = true }
    let done = finished
    lock.unlock()
    if done { break }
    RunLoop.current.run(until: Date().addingTimeInterval(0.02))
  }
  lock.lock(); defer { lock.unlock() }
  file = nil  // closes the file and finishes the AAC stream
  if !finished {
    synthesizer.stopSpeaking(at: .immediate)
    try? FileManager.default.removeItem(at: url)
    return ["ok": false, "error": "timed out"]
  }
  if let failure {
    try? FileManager.default.removeItem(at: url)
    return ["ok": false, "error": failure]
  }
  if frames == 0 { return ["ok": false, "error": "no audio"] }
  return ["ok": true, "seconds": Double(frames) / sampleRate]
}

let mode = CommandLine.arguments.dropFirst().first ?? "list"
let voices = koreanVoices().map(describe)

if mode == "list" {
  emit(["voices": voices])
  exit(0)
}

emit(["ready": true, "voices": voices])
while let line = readLine() {
  guard let data = line.data(using: .utf8),
        let request = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
        let voice = request["voice"] as? String, let text = request["text"] as? String,
        let out = request["out"] as? String else {
    emit(["ok": false, "error": "bad request"])
    continue
  }
  let rate = (request["rate"] as? NSNumber)?.floatValue ?? AVSpeechUtteranceDefaultSpeechRate
  emit(render(voiceID: voice, rate: rate, text: text, out: out))
}
