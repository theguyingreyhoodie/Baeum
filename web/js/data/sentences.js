// Sentences to build. Tiles are the words of the sentence (split on spaces).
// free: how many tiles at the end are fixed; the tiles before them may come in any order
//       (Korean word order is flexible before the verb). 0 means only the given order is accepted.
// wrong: distractor tiles — the classic mistakes (a wrong particle or form).
// [korean, english, free, wrong (comma separated), grammar ids]

const RAW = [
  ['저는 학생이에요.', 'I am a student.', 0, '저를,학생예요', 'eun-neun,ieyo'],
  ['이름이 뭐예요?', 'What is your name?', 0, '이름을,뭐이에요', 'i-ga,ieyo'],
  ['저는 인도 사람이에요.', 'I am Indian.', 0, '저가', 'eun-neun,ieyo'],
  ['이것은 제 책이에요.', 'This is my book.', 0, '저', 'igeot,ui'],
  ['화장실이 어디에 있어요?', 'Where is the toilet?', 0, '화장실을,어디에서', 'itda,e-place'],
  ['저는 커피를 좋아해요.', 'I like coffee.', 1, '커피에', 'eul-reul'],
  ['동생이 한 명 있어요.', 'I have one younger sibling.', 0, '하나', 'itda,numbers'],
  ['오늘 날씨가 좋아요.', 'The weather is nice today.', 1, '날씨를', 'i-ga'],
  ['지금 몇 시예요?', 'What time is it now?', 0, '시이에요', 'numbers'],
  ['저는 매일 아침 일곱 시에 일어나요.', 'I get up at seven every morning.', 0, '칠', 'e-time,numbers'],
  ['학교에 버스로 가요.', 'I go to school by bus.', 1, '버스으로,학교에서', 'euro,e-place'],
  ['도서관에서 책을 읽어요.', 'I read a book in the library.', 1, '도서관에', 'eseo'],
  ['어제 친구를 만났어요.', 'I met a friend yesterday.', 1, '친구가,만나요', 'past'],
  ['주말에 영화를 볼 거예요.', 'I will watch a film at the weekend.', 0, '보을', 'future,e-time'],
  ['저는 고기를 안 먹어요.', 'I don\'t eat meat.', 2, '않아요', 'an'],
  ['김치가 너무 매워요.', 'The kimchi is too spicy.', 0, '맵어요', 'irregular'],
  ['한국어는 어렵지만 재미있어요.', 'Korean is difficult but fun.', 0, '어려워지만', 'jiman'],
  ['같이 점심 먹을까요?', 'Shall we have lunch together?', 1, '먹을게요?', 'kkayo'],
  ['창문 좀 열어 주세요.', 'Please open the window.', 0, '열', 'juseyo'],
  ['여기 앉아도 돼요?', 'May I sit here?', 0, '앉어도', 'dodwae'],
  ['저는 한국에 가고 싶어요.', 'I want to go to Korea.', 2, '한국에서', 'sipda'],
  ['배가 아파서 병원에 갔어요.', 'My stomach hurt, so I went to hospital.', 0, '아팠어서', 'aseo'],
  ['비가 오니까 우산을 가져가세요.', 'It is raining, so take an umbrella.', 0, '와서', 'nikka'],
  ['시간이 있으면 같이 가요.', 'If you have time, let\'s go together.', 0, '있면', 'myeon'],
  ['밥을 먹은 후에 커피를 마셔요.', 'I drink coffee after eating.', 0, '먹는', 'jeone'],
  ['자기 전에 책을 읽어요.', 'I read before going to bed.', 0, '잔', 'jeone'],
  ['음악을 들으면서 공부해요.', 'I study while listening to music.', 0, '듣으면서', 'myeonseo,irregular'],
  ['저는 매운 음식을 좋아해요.', 'I like spicy food.', 0, '맵은', 'modifier'],
  ['어제 본 영화가 재미있었어요.', 'The film I saw yesterday was fun.', 0, '보는', 'modifier'],
  ['내일은 비가 올 거예요.', 'It will rain tomorrow.', 0, '비를', 'future'],
  ['백화점에 옷을 사러 가요.', 'I am going to the department store to buy clothes.', 0, '살러', 'reo'],
  ['이 가방은 얼마예요?', 'How much is this bag?', 0, '얼마이에요', 'ieyo'],
  ['사과 세 개 주세요.', 'Three apples, please.', 0, '삼', 'numbers'],
  ['커피 두 잔 주세요.', 'Two coffees, please.', 0, '둘', 'numbers'],
  ['지하철역이 어디에 있어요?', 'Where is the underground station?', 0, '어디에서', 'itda'],
  ['오른쪽으로 가세요.', 'Please go to the right.', 0, '오른쪽로', 'euro'],
  ['저는 서울에 살아요.', 'I live in Seoul.', 1, '서울을', 'e-place'],
  ['형은 회사원이고 누나는 학생이에요.', 'My older brother is an office worker and my older sister is a student.', 0, '회사원고', 'go'],
  ['동생이 저보다 키가 더 커요.', 'My younger sibling is taller than me.', 0, '저부터', 'boda'],
  ['친구한테 선물을 줬어요.', 'I gave a present to a friend.', 1, '친구에', 'ege'],
  ['할머니께서 주무세요.', 'Grandmother is sleeping.', 0, '자세요', 'honorific'],
  ['저는 수영을 못 해요.', 'I can\'t swim.', 0, '안', 'mot'],
  ['늦어서 죄송합니다.', 'Sorry I am late.', 0, '늦었어서', 'aseo'],
  ['여기에서 사진을 찍으면 안 돼요.', 'You must not take photos here.', 0, '찍면', 'myeonandwae'],
  ['주말에 보통 뭐 해요?', 'What do you usually do at the weekend?', 0, '했어요?', 'ayo'],
  ['요즘 날씨가 너무 추워요.', 'It is too cold these days.', 0, '춥어요', 'irregular'],
  ['한국 음식을 먹어 봤어요?', 'Have you tried Korean food?', 0, '먹고', 'boda-try'],
  ['저는 한국 드라마를 자주 봐요.', 'I often watch Korean dramas.', 0, '봐어요', 'ayo'],
  ['수업이 몇 시에 끝나요?', 'What time does class end?', 0, '시에서', 'e-time'],
  ['집에서 학교까지 얼마나 걸려요?', 'How long does it take from home to school?', 0, '집에', 'buteo'],
  ['지하철로 삼십 분쯤 걸려요.', 'It takes about thirty minutes by underground.', 0, '서른', 'numbers'],
  ['생일이 언제예요?', 'When is your birthday?', 0, '언제이에요?', 'ieyo'],
  ['제 생일은 유월 십오 일이에요.', 'My birthday is 15 June.', 0, '육월', 'numbers'],
  ['이번 방학에 제주도로 여행을 가려고 해요.', 'I am planning to travel to Jeju Island this holiday.', 0, '가러고', 'ryeogo'],
  ['감기에 걸려서 약을 먹었어요.', 'I caught a cold, so I took medicine.', 0, '감기를', 'aseo'],
  ['그 사람은 노래를 정말 잘해요.', 'That person sings really well.', 0, '노래가', 'eul-reul'],
  ['가방 안에 책하고 공책이 있어요.', 'There is a book and a notebook in the bag.', 0, '안에서', 'hago,itda'],
  ['우리 집은 학교 근처에 있어요.', 'My house is near the school.', 0, '근처에서', 'e-place'],
  ['저는 인도에서 왔어요.', 'I am from India.', 1, '인도에', 'eseo'],
  ['시험이 있어서 열심히 공부해야 해요.', 'I have an exam, so I have to study hard.', 0, '공부해도', 'yahae,aseo'],
  ['커피를 마시고 싶은데 돈이 없어요.', 'I want a coffee but I have no money.', 0, '싶는데', 'neunde,sipda'],
  ['이 식당은 싸고 맛있어요.', 'This restaurant is cheap and good.', 0, '싼고', 'go'],
  ['선생님, 질문이 있어요.', 'Teacher, I have a question.', 0, '질문을', 'itda'],
  ['다시 한번 말해 주세요.', 'Please say it once more.', 0, '말하', 'juseyo'],
  ['저는 한국어를 조금 할 수 있어요.', 'I can speak a little Korean.', 0, '하을', 'can'],
  ['어디에서 내려요?', 'Where do I get off?', 0, '어디를', 'eseo'],
  ['다음 역에서 갈아타세요.', 'Change at the next station.', 0, '역에', 'eseo,seyo'],
  ['이 버스가 시청에 가요?', 'Does this bus go to City Hall?', 0, '시청에서', 'e-place'],
  ['영수증 좀 주세요.', 'Can I have the receipt, please?', 0, '주어세요', 'seyo'],
  ['카드로 계산해도 돼요?', 'Can I pay by card?', 0, '카드으로', 'dodwae,euro'],
  ['날씨가 맑고 따뜻해요.', 'The weather is clear and warm.', 0, '맑아고', 'go'],
  ['겨울에는 눈이 많이 와요.', 'It snows a lot in winter.', 0, '많은', 'e-time'],
  ['주말에 친구 집에 놀러 갈 거예요.', 'I am going over to a friend\'s house at the weekend.', 0, '놀으러', 'reo,future'],
  ['제가 저녁을 살게요.', 'I will buy dinner.', 0, '살까요', 'lgeyo'],
  ['너무 걱정하지 마세요.', 'Don\'t worry too much.', 0, '안', 'jimaseyo'],
  ['한국어를 잘하시네요!', 'You speak Korean well!', 0, '잘해네요', 'neyo'],
  ['오늘 정말 덥죠?', 'It is really hot today, isn\'t it?', 0, '더워죠?', 'jiyo'],
  ['저는 아침에 빵하고 우유를 먹어요.', 'I have bread and milk in the morning.', 0, '빵와', 'hago'],
  ['도서관은 몇 층에 있어요?', 'Which floor is the library on?', 0, '층에서', 'itda'],
  ['이 옷을 입어 봐도 돼요?', 'May I try these clothes on?', 0, '입고', 'dodwae,boda-try'],
];

export const SENTENCES = RAW.map(([ko, en, free, wrong, tags], i) => {
  const end = ko.match(/[.?!]$/)?.[0] || '';
  const body = end ? ko.slice(0, -1) : ko;
  return { id: 's' + (i + 1), ko, en, end, tiles: body.split(' '), free, wrong: wrong ? wrong.split(',').map((w) => w.replace(/[.?!]$/, '')) : [], tags: tags.split(','), order: i };
});

// Every arrangement accepted for a sentence: the given order, plus reorderings of the free part.
export function acceptedOrders(s) {
  const tiles = s.tiles;
  if (!s.free || tiles.length - s.free < 2) return [tiles.join(' ')];
  const head = tiles.slice(0, tiles.length - s.free), tail = tiles.slice(tiles.length - s.free);
  const out = new Set();
  const perm = (arr, acc) => {
    if (!arr.length) { out.add([...acc, ...tail].join(' ')); return; }
    arr.forEach((x, i) => perm([...arr.slice(0, i), ...arr.slice(i + 1)], [...acc, x]));
  };
  perm(head, []);
  return [tiles.join(' '), ...[...out].filter((o) => o !== tiles.join(' '))];
}
