// TOPIK I vocabulary, grouped by the exam's everyday topics.
// One line per word: korean | english | part of speech | topic | level | irregular class (optional)
// level 1 = core words learned first, 2 = next, 3 = to round out Level 2.
// pos: n noun, v verb, a adjective, adv adverb, pron pronoun, det determiner, num number, cnt counter,
//      conj connector, int interjection, x expression

export const TOPICS = {
  greet: { en: 'Greetings and set phrases', ko: '인사' },
  people: { en: 'People and family', ko: '사람·가족' },
  body: { en: 'Body and health', ko: '몸·건강' },
  food: { en: 'Food and drink', ko: '음식' },
  home: { en: 'Home and daily life', ko: '집·생활' },
  place: { en: 'Places and directions', ko: '장소·위치' },
  trans: { en: 'Transport and travel', ko: '교통·여행' },
  time: { en: 'Time and dates', ko: '시간·날짜' },
  num: { en: 'Numbers and counters', ko: '숫자·단위' },
  shop: { en: 'Shopping and money', ko: '쇼핑·돈' },
  school: { en: 'School and study', ko: '학교·공부' },
  work: { en: 'Work and jobs', ko: '일·직업' },
  hobby: { en: 'Hobbies and free time', ko: '취미·여가' },
  weather: { en: 'Weather and seasons', ko: '날씨·계절' },
  nature: { en: 'Nature and animals', ko: '자연·동물' },
  feel: { en: 'Feelings and character', ko: '감정·성격' },
  clothes: { en: 'Clothes and colours', ko: '옷·색깔' },
  comm: { en: 'Phone, mail and talking', ko: '연락' },
  desc: { en: 'Describing things', ko: '형용사' },
  adv: { en: 'Adverbs and connectors', ko: '부사·접속사' },
  q: { en: 'Question words and pointers', ko: '의문사·지시어' },
  verb: { en: 'Everyday actions', ko: '동사' },
};

const RAW = `
안녕하세요|hello (polite)|x|greet|1
안녕히 가세요|goodbye (to someone leaving)|x|greet|1
안녕히 계세요|goodbye (when you are the one leaving)|x|greet|1
감사합니다|thank you (formal)|x|greet|1
고맙습니다|thank you|x|greet|1
죄송합니다|I am sorry (formal)|x|greet|1
미안합니다|I am sorry|x|greet|1
괜찮아요|it's okay; I'm fine|x|greet|1
네|yes|int|greet|1
아니요|no|int|greet|1
처음 뵙겠습니다|how do you do (meeting for the first time)|x|greet|1
반갑습니다|nice to meet you; glad to see you|x|greet|1
만나서 반갑습니다|pleased to meet you|x|greet|1
잘 부탁드립니다|I look forward to working with you|x|greet|2
실례합니다|excuse me|x|greet|2
잠깐만요|just a moment|x|greet|1
여보세요|hello (on the phone)|x|greet|1
축하합니다|congratulations|x|greet|1
잘 먹겠습니다|thank you for the meal (before eating)|x|greet|1
잘 먹었습니다|I enjoyed the meal (after eating)|x|greet|1
어서 오세요|welcome (in a shop)|x|greet|1
수고하셨습니다|thank you for your hard work|x|greet|2
천만에요|you are welcome|x|greet|2
알겠습니다|I understand; all right|x|greet|1
모르겠습니다|I don't know|x|greet|1
다시 한번 말해 주세요|please say it once more|x|greet|1
천천히 말해 주세요|please speak slowly|x|greet|1
안녕|hi; bye (casual)|int|greet|1
글쎄요|well, I am not sure|int|greet|2
맞아요|that's right|x|greet|1
좋아요|good; okay; I like it|x|greet|1
주세요|please give me|x|greet|1
여기요|excuse me (calling staff)|x|greet|1
저기요|excuse me (to get attention)|x|greet|1
예|yes (formal)|int|greet|2
그럼요|of course|int|greet|3
사람|person|n|people|1
저|I (humble); that (over there)|pron|people|1
나|I (casual)|pron|people|1
제|my (humble)|pron|people|1
내|my (casual)|pron|people|2
우리|we; our|pron|people|1
저희|we; our (humble)|pron|people|2
너|you (casual)|pron|people|2
가족|family|n|people|1
아버지|father|n|people|1
어머니|mother|n|people|1
아빠|dad|n|people|1
엄마|mum|n|people|1
부모님|parents|n|people|1
할아버지|grandfather|n|people|1
할머니|grandmother|n|people|1
형|older brother (said by a male)|n|people|1
오빠|older brother (said by a female)|n|people|1
누나|older sister (said by a male)|n|people|1
언니|older sister (said by a female)|n|people|1
동생|younger sibling|n|people|1
남동생|younger brother|n|people|1
여동생|younger sister|n|people|1
형제|siblings; brothers|n|people|2
남편|husband|n|people|1
아내|wife|n|people|1
부부|married couple|n|people|2
아들|son|n|people|1
딸|daughter|n|people|1
아이|child|n|people|1
아기|baby|n|people|1
삼촌|uncle (father's brother)|n|people|2
이모|aunt (mother's sister)|n|people|2
고모|aunt (father's sister)|n|people|3
사촌|cousin|n|people|3
친척|relative|n|people|3
친구|friend|n|people|1
남자|man; male|n|people|1
여자|woman; female|n|people|1
남자 친구|boyfriend|n|people|1
여자 친구|girlfriend|n|people|1
어른|adult|n|people|2
학생|student|n|people|1
선생님|teacher|n|people|1
이름|name|n|people|1
나이|age|n|people|1
생일|birthday|n|people|1
결혼|marriage|n|people|2
결혼하다|to marry|v|people|1
손님|guest; customer|n|people|1
분|person (honorific); minute|n|people|1
씨|Mr / Ms (after a name)|n|people|1
외국인|foreigner|n|people|1
한국 사람|Korean (person)|n|people|1
나라|country|n|people|1
한국|Korea|n|people|1
미국|the United States|n|people|1
중국|China|n|people|1
일본|Japan|n|people|1
인도|India|n|people|1
영국|the United Kingdom|n|people|2
프랑스|France|n|people|2
독일|Germany|n|people|2
베트남|Vietnam|n|people|2
태국|Thailand|n|people|3
호주|Australia|n|people|3
캐나다|Canada|n|people|3
러시아|Russia|n|people|3
고향|hometown|n|people|1
주소|address|n|people|2
이웃|neighbour|n|people|3
동료|colleague|n|people|2
사장님|boss; owner (of a business)|n|people|2
부장님|head of department|n|people|3
선배|senior (at school or work)|n|people|2
후배|junior (at school or work)|n|people|2
모두|everyone; all|adv|people|1
다|all; everything|adv|people|1
혼자|alone|adv|people|1
같이|together|adv|people|1
함께|together|adv|people|2
몸|body|n|body|1
머리|head; hair|n|body|1
얼굴|face|n|body|1
눈|eye; snow|n|body|1
코|nose|n|body|1
입|mouth|n|body|1
귀|ear|n|body|1
목|neck; throat|n|body|1
어깨|shoulder|n|body|2
팔|arm|n|body|1
손|hand|n|body|1
손가락|finger|n|body|2
다리|leg; bridge|n|body|1
발|foot|n|body|1
배|stomach; boat; pear|n|body|1
허리|waist; lower back|n|body|2
등|back (of the body)|n|body|3
가슴|chest|n|body|3
키|height (of a person)|n|body|1
건강|health|n|body|1
건강하다|to be healthy|a|body|1
병|illness; bottle|n|body|1
병원|hospital|n|body|1
약|medicine|n|body|1
약국|pharmacy|n|body|1
의사|doctor|n|body|1
간호사|nurse|n|body|1
감기|a cold|n|body|1
기침|cough|n|body|2
콧물|runny nose|n|body|3
두통|headache|n|body|3
아프다|to hurt; to be ill|a|body|1
다치다|to get hurt|v|body|1
낫다|to get better (recover)|v|body|2|ㅅ
피곤하다|to be tired|a|body|1
졸리다|to be sleepy|a|body|2
배고프다|to be hungry|a|body|1
배부르다|to be full (after eating)|a|body|1|르
목마르다|to be thirsty|a|body|2|르
쉬다|to rest|v|body|1
푹|deeply, well (rest, sleep)|adv|body|3
입원하다|to be admitted to hospital|v|body|3
퇴원하다|to leave hospital|v|body|3
주사|injection|n|body|3
검사|test, check-up|n|body|3
수술|surgery|n|body|3
치과|dentist|n|body|2
눈물|tears|n|body|3
소리|sound|n|body|1
목소리|voice|n|body|2
땀|sweat|n|body|3
음식|food|n|food|1
밥|rice; a meal|n|food|1
식사|meal|n|food|1
식사하다|to have a meal|v|food|1
물|water|n|food|1
차|tea; car|n|food|1
커피|coffee|n|food|1
우유|milk|n|food|1
주스|juice|n|food|1
술|alcohol|n|food|1
맥주|beer|n|food|1
소주|soju|n|food|2
콜라|cola|n|food|2
빵|bread|n|food|1
과일|fruit|n|food|1
사과|apple; apology|n|food|1
바나나|banana|n|food|1
딸기|strawberry|n|food|1
포도|grapes|n|food|1
수박|watermelon|n|food|2
귤|tangerine|n|food|2
야채|vegetables|n|food|1
채소|vegetables|n|food|2
고기|meat|n|food|1
소고기|beef|n|food|2
돼지고기|pork|n|food|2
닭고기|chicken (meat)|n|food|2
생선|fish (as food)|n|food|1
계란|egg|n|food|1
달걀|egg|n|food|2
김치|kimchi|n|food|1
라면|ramyeon (instant noodles)|n|food|1
비빔밥|bibimbap|n|food|1
불고기|bulgogi|n|food|1
김밥|gimbap|n|food|1
떡볶이|tteokbokki (spicy rice cakes)|n|food|1
냉면|cold noodles|n|food|2
국|soup|n|food|2
찌개|stew|n|food|1
김치찌개|kimchi stew|n|food|1
된장찌개|soybean paste stew|n|food|2
삼겹살|pork belly|n|food|2
떡|rice cake|n|food|2
만두|dumplings|n|food|2
치킨|fried chicken|n|food|2
피자|pizza|n|food|2
햄버거|hamburger|n|food|2
케이크|cake|n|food|2
과자|snack; biscuit|n|food|2
아이스크림|ice cream|n|food|1
사탕|sweets, candy|n|food|3
설탕|sugar|n|food|3
소금|salt|n|food|3
간장|soy sauce|n|food|3
쌀|rice (uncooked)|n|food|2
반찬|side dish|n|food|2
도시락|packed lunch|n|food|2
메뉴|menu|n|food|2
맛|taste|n|food|1
맛있다|to be delicious|a|food|1
맛없다|to taste bad|a|food|1
달다|to be sweet|a|food|1
짜다|to be salty|a|food|1
맵다|to be spicy|a|food|1|ㅂ
시다|to be sour|a|food|2
싱겁다|to be bland|a|food|3|ㅂ
뜨겁다|to be hot (to the touch)|a|food|1|ㅂ
차갑다|to be cold (to the touch)|a|food|1|ㅂ
먹다|to eat|v|food|1
마시다|to drink|v|food|1
드시다|to eat, to drink (honorific)|v|food|2
요리|cooking; a dish|n|food|1
요리하다|to cook|v|food|1
굽다|to grill, to bake|v|food|3|ㅂ
끓이다|to boil|v|food|3
배달|delivery|n|food|3
시키다|to order (food); to make someone do|v|food|2
주문하다|to order|v|food|2
그릇|bowl|n|food|3
컵|cup|n|food|2
숟가락|spoon|n|food|2
젓가락|chopsticks|n|food|2
접시|plate|n|food|3
냉장고|fridge|n|home|2
집|house; home|n|home|1
방|room|n|home|1
문|door|n|home|1
창문|window|n|home|1
부엌|kitchen|n|home|2
화장실|toilet; bathroom|n|home|1
거실|living room|n|home|2
침대|bed|n|home|1
책상|desk|n|home|1
의자|chair|n|home|1
소파|sofa|n|home|2
옷장|wardrobe|n|home|2
텔레비전|television|n|home|1
컴퓨터|computer|n|home|1
시계|clock; watch|n|home|1
가방|bag|n|home|1
열쇠|key|n|home|2
청소|cleaning|n|home|1
청소하다|to clean|v|home|1
빨래|laundry|n|home|2
빨래하다|to do the laundry|v|home|2
설거지|washing the dishes|n|home|2
설거지하다|to wash the dishes|v|home|2
샤워하다|to shower|v|home|1
씻다|to wash|v|home|1
자다|to sleep|v|home|1
일어나다|to get up|v|home|1
눕다|to lie down|v|home|2|ㅂ
앉다|to sit|v|home|1
서다|to stand|v|home|2
살다|to live|v|home|1
이사|moving house|n|home|2
이사하다|to move house|v|home|2
아파트|flat, apartment|n|home|1
하숙집|boarding house|n|home|3
불|fire; light|n|home|2
켜다|to turn on|v|home|1
끄다|to turn off|v|home|1
열다|to open|v|home|1
닫다|to close|v|home|1
쓰레기|rubbish|n|home|2
버리다|to throw away|v|home|2
놓다|to put, to place|v|home|2
넣다|to put in|v|home|2
꺼내다|to take out|v|home|3
찾다|to look for; to find; to withdraw (money)|v|home|1
잃어버리다|to lose (something)|v|home|2
잊어버리다|to forget|v|home|2
잊다|to forget|v|home|2
기억하다|to remember|v|home|2
생활|daily life|n|home|2
준비|preparation|n|home|2
준비하다|to prepare|v|home|1
물건|thing; goods|n|home|1
거울|mirror|n|home|3
수건|towel|n|home|2
비누|soap|n|home|3
칫솔|toothbrush|n|home|3
치약|toothpaste|n|home|3
이를 닦다|to brush your teeth|x|home|2
닦다|to wipe; to brush|v|home|2
세수하다|to wash your face|v|home|2
화장하다|to put on make-up|v|home|3
자리|seat; place|n|home|2
곳|place|n|place|1
장소|place, venue|n|place|2
여기|here|pron|place|1
거기|there|pron|place|1
저기|over there|pron|place|1
학교|school|n|place|1
회사|company|n|place|1
은행|bank|n|place|1
우체국|post office|n|place|1
시장|market|n|place|1
백화점|department store|n|place|1
마트|supermarket|n|place|1
편의점|convenience store|n|place|1
가게|shop|n|place|1
식당|restaurant|n|place|1
카페|café|n|place|1
커피숍|coffee shop|n|place|2
도서관|library|n|place|1
공원|park|n|place|1
극장|theatre; cinema|n|place|2
영화관|cinema|n|place|1
박물관|museum|n|place|2
미술관|art gallery|n|place|3
서점|bookshop|n|place|2
빵집|bakery|n|place|2
꽃집|florist|n|place|2
미용실|hair salon|n|place|2
경찰서|police station|n|place|2
대사관|embassy|n|place|3
노래방|karaoke room|n|place|2
사무실|office|n|place|1
교실|classroom|n|place|1
운동장|sports ground|n|place|2
수영장|swimming pool|n|place|2
동물원|zoo|n|place|2
바다|sea|n|place|1
산|mountain|n|place|1
강|river|n|place|1
시내|town centre|n|place|2
동네|neighbourhood|n|place|2
도시|city|n|place|2
시골|countryside|n|place|2
길|road; way|n|place|1
거리|street; distance|n|place|2
건물|building|n|place|2
위|top; above|n|place|1
아래|bottom; below|n|place|1
밑|under|n|place|2
앞|front|n|place|1
뒤|back; behind|n|place|1
옆|side; next to|n|place|1
안|inside; not (before a verb)|n|place|1
밖|outside|n|place|1
속|inside (deep within)|n|place|3
사이|between|n|place|1
근처|nearby|n|place|1
가운데|middle|n|place|2
오른쪽|right side|n|place|1
왼쪽|left side|n|place|1
쪽|side, direction|n|place|2
건너편|the other side (across)|n|place|3
동쪽|east|n|place|3
서쪽|west|n|place|3
남쪽|south|n|place|3
북쪽|north|n|place|3
가깝다|to be near|a|place|1|ㅂ
멀다|to be far|a|place|1
있다|to be (somewhere); to have|v|place|1
없다|to not be; to not have|v|place|1
계시다|to be (somewhere; honorific)|v|place|2
가다|to go|v|place|1
오다|to come|v|place|1
다니다|to attend; to go regularly|v|place|1
돌아가다|to go back|v|place|2
돌아오다|to come back|v|place|2
지나다|to pass|v|place|2
들어가다|to go in|v|place|1
들어오다|to come in|v|place|1
나가다|to go out|v|place|1
나오다|to come out|v|place|1
방문하다|to visit|v|place|3
구경하다|to look around; to see the sights|v|place|2
만나다|to meet|v|place|1
기다리다|to wait|v|place|1
교통|traffic; transport|n|trans|2
버스|bus|n|trans|1
지하철|underground, subway|n|trans|1
택시|taxi|n|trans|1
기차|train|n|trans|1
비행기|aeroplane|n|trans|1
자전거|bicycle|n|trans|1
자동차|car|n|trans|2
오토바이|motorbike|n|trans|3
타다|to ride; to get on|v|trans|1
내리다|to get off; to fall (rain, snow)|v|trans|1
갈아타다|to change (trains, buses)|v|trans|2
운전하다|to drive|v|trans|1
걷다|to walk|v|trans|1|ㄷ
걸어가다|to walk (there)|v|trans|2
뛰다|to run; to jump|v|trans|2
공항|airport|n|trans|1
역|station|n|trans|1
지하철역|underground station|n|trans|1
정류장|stop (bus)|n|trans|2
버스 정류장|bus stop|n|trans|1
호텔|hotel|n|trans|1
표|ticket|n|trans|1
기차표|train ticket|n|trans|2
여권|passport|n|trans|2
여행|trip, travel|n|trans|1
여행하다|to travel|v|trans|1
관광|sightseeing|n|trans|3
지도|map|n|trans|1
길을 잃다|to get lost|x|trans|3
막히다|to be blocked (traffic)|v|trans|2
빠르다|to be fast|a|trans|1|르
느리다|to be slow|a|trans|2
출구|exit|n|trans|2
입구|entrance|n|trans|2
도착하다|to arrive|v|trans|1
출발하다|to depart|v|trans|1
건너다|to cross|v|trans|2
신호등|traffic lights|n|trans|3
횡단보도|pedestrian crossing|n|trans|3
쭉|straight on|adv|trans|3
짐|luggage|n|trans|2
예약|reservation|n|trans|2
예약하다|to book, to reserve|v|trans|1
휴가|holiday (from work)|n|trans|2
외국|foreign country|n|trans|2
해외|overseas|n|trans|3
시간|time; hour|n|time|1
시|o'clock|cnt|time|1
오늘|today|n|time|1
어제|yesterday|n|time|1
내일|tomorrow|n|time|1
모레|the day after tomorrow|n|time|2
그저께|the day before yesterday|n|time|3
지금|now|n|time|1
아까|a moment ago|adv|time|2
나중에|later|adv|time|1
요즘|these days|n|time|1
날|day|n|time|1
날짜|date|n|time|2
주|week|n|time|2
주말|weekend|n|time|1
평일|weekday|n|time|2
이번 주|this week|n|time|1
지난주|last week|n|time|1
다음 주|next week|n|time|1
달|month; moon|n|time|2
월|month (in dates)|cnt|time|1
이번 달|this month|n|time|1
지난달|last month|n|time|1
다음 달|next month|n|time|1
해|year; sun|n|time|2
년|year (in dates)|cnt|time|1
올해|this year|n|time|1
작년|last year|n|time|1
내년|next year|n|time|1
월요일|Monday|n|time|1
화요일|Tuesday|n|time|1
수요일|Wednesday|n|time|1
목요일|Thursday|n|time|1
금요일|Friday|n|time|1
토요일|Saturday|n|time|1
일요일|Sunday|n|time|1
무슨 요일|what day of the week|x|time|1
아침|morning; breakfast|n|time|1
점심|lunch; midday|n|time|1
저녁|evening; dinner|n|time|1
오전|morning; a.m.|n|time|1
오후|afternoon; p.m.|n|time|1
밤|night|n|time|1
새벽|dawn, early morning|n|time|2
낮|daytime|n|time|2
매일|every day|adv|time|1
매주|every week|adv|time|2
매년|every year|adv|time|3
항상|always|adv|time|1
자주|often|adv|time|1
가끔|sometimes|adv|time|1
보통|usually|adv|time|1
벌써|already|adv|time|2
아직|yet; still|adv|time|1
이미|already|adv|time|3
먼저|first, before (others)|adv|time|1
다음|next|n|time|1
처음|the first time; the beginning|n|time|1
마지막|last|n|time|2
동안|during; for (a period)|n|time|1
전|before; ago|n|time|1
후|after|n|time|1
때|time; when|n|time|1
쯤|about, around|n|time|2
반|half; class (group)|n|time|1
시작|start|n|time|2
시작하다|to start|v|time|1
끝|end|n|time|2
끝나다|to end|v|time|1
끝내다|to finish (something)|v|time|2
걸리다|to take (time); to catch (a cold)|v|time|1
늦다|to be late|a|time|1
늦게|late|adv|time|1
일찍|early|adv|time|1
설날|Lunar New Year|n|time|2
추석|Chuseok (harvest festival)|n|time|2
크리스마스|Christmas|n|time|2
방금|just now|adv|time|3
곧|soon|adv|time|2
잠깐|for a moment|adv|time|2
오래|for a long time|adv|time|2
하나|one (native)|num|num|1
둘|two (native)|num|num|1
셋|three (native)|num|num|1
넷|four (native)|num|num|1
다섯|five (native)|num|num|1
여섯|six (native)|num|num|1
일곱|seven (native)|num|num|1
여덟|eight (native)|num|num|1
아홉|nine (native)|num|num|1
열|ten (native); fever|num|num|1
스물|twenty (native)|num|num|2
서른|thirty (native)|num|num|2
마흔|forty (native)|num|num|3
쉰|fifty (native)|num|num|3
백|hundred|num|num|1
천|thousand|num|num|1
만|ten thousand; only|num|num|1
억|hundred million|num|num|3
원|won (currency)|cnt|num|1
개|item (counter); dog|cnt|num|1
명|people (counter)|cnt|num|1
살|years of age (counter); flesh|cnt|num|1
권|books (counter)|cnt|num|2
장|sheets, tickets (counter)|cnt|num|2
잔|cup, glass (counter)|cnt|num|2
마리|animals (counter)|cnt|num|2
대|cars, machines (counter)|cnt|num|2
번|number; times (counter)|cnt|num|1
층|floor (of a building)|cnt|num|1
벌|clothes (counter)|cnt|num|3
켤레|pairs (shoes, socks)|cnt|num|3
번째|-th (first, second ...)|cnt|num|2
몇|how many; what (number)|det|num|1
얼마|how much|n|num|1
얼마나|how (much, long, far)|adv|num|1
많이|a lot|adv|num|1
조금|a little|adv|num|1
좀|a little; please (softener)|adv|num|1
더|more|adv|num|1
덜|less|adv|num|3
제일|the most|adv|num|1
가장|the most|adv|num|2
많다|to be many, much|a|num|1
적다|to be few; to write down|a|num|2
전부|all; in total|n|num|2
도|degrees (temperature)|cnt|num|2
킬로그램|kilogram|cnt|num|3
미터|metre|cnt|num|3
쇼핑|shopping|n|shop|1
쇼핑하다|to go shopping|v|shop|1
돈|money|n|shop|1
값|price|n|shop|2
가격|price|n|shop|2
사다|to buy|v|shop|1
팔다|to sell|v|shop|1
싸다|to be cheap; to wrap|a|shop|1
비싸다|to be expensive|a|shop|1
카드|card|n|shop|1
현금|cash|n|shop|2
신용카드|credit card|n|shop|3
지갑|wallet, purse|n|shop|2
영수증|receipt|n|shop|3
할인|discount|n|shop|2
세일|sale|n|shop|3
바꾸다|to change; to exchange|v|shop|1
교환하다|to exchange (goods)|v|shop|3
환불하다|to get a refund|v|shop|3
고르다|to choose|v|shop|2|르
사이즈|size|n|shop|2
주인|owner|n|shop|2
점원|shop assistant|n|shop|3
내다|to pay; to hand in|v|shop|2
받다|to receive|v|shop|1
주다|to give|v|shop|1
드리다|to give (honorific)|v|shop|2
빌리다|to borrow|v|shop|2
빌려주다|to lend|v|shop|3
선물|present, gift|n|shop|1
통장|bank account book|n|shop|3
환전하다|to exchange money|v|shop|3
달러|dollar|n|shop|2
남다|to be left over|v|shop|3
필요하다|to need; to be necessary|a|shop|1
충분하다|to be enough|a|shop|3
공부|study|n|school|1
공부하다|to study|v|school|1
배우다|to learn|v|school|1
가르치다|to teach|v|school|1
수업|class, lesson|n|school|1
숙제|homework|n|school|1
시험|exam|n|school|1
시험을 보다|to take an exam|x|school|1
문제|question; problem|n|school|1
질문|question|n|school|1
질문하다|to ask a question|v|school|1
대답|answer, reply|n|school|2
대답하다|to answer|v|school|1
답|answer|n|school|2
연습|practice|n|school|1
연습하다|to practise|v|school|1
복습하다|to review (a lesson)|v|school|3
예습하다|to prepare (a lesson)|v|school|3
읽다|to read|v|school|1
쓰다|to write; to use; to wear (a hat); to be bitter|v|school|1
듣다|to listen; to hear|v|school|1|ㄷ
말하다|to speak; to say|v|school|1
보다|to see; to watch; to take (an exam)|v|school|1
알다|to know|v|school|1
모르다|to not know|v|school|1|르
이해하다|to understand|v|school|2
생각|thought|n|school|1
생각하다|to think|v|school|1
대학교|university|n|school|1
대학생|university student|n|school|1
고등학교|high school|n|school|2
중학교|middle school|n|school|2
초등학교|primary school|n|school|2
유학생|international student|n|school|1
유학|studying abroad|n|school|2
졸업|graduation|n|school|2
졸업하다|to graduate|v|school|2
기숙사|dormitory|n|school|2
방학|school holidays|n|school|1
전공|major (subject)|n|school|2
한국어|Korean (language)|n|school|1
영어|English (language)|n|school|1
중국어|Chinese (language)|n|school|2
일본어|Japanese (language)|n|school|2
외국어|foreign language|n|school|2
말|words, speech; horse|n|school|1
단어|word|n|school|1
문장|sentence|n|school|2
문법|grammar|n|school|2
발음|pronunciation|n|school|1
글|writing, text|n|school|2
글자|letter, character|n|school|2
책|book|n|school|1
공책|notebook|n|school|1
교과서|textbook|n|school|2
사전|dictionary|n|school|1
연필|pencil|n|school|1
볼펜|ballpoint pen|n|school|1
지우개|eraser|n|school|2
종이|paper|n|school|1
학년|school year|n|school|2
수학|maths|n|school|2
과학|science|n|school|3
역사|history|n|school|2
점수|score, mark|n|school|2
성적|grades|n|school|3
틀리다|to be wrong|v|school|1
맞다|to be right; to fit|v|school|1
어렵다|to be difficult|a|school|1|ㅂ
쉽다|to be easy|a|school|1|ㅂ
열심히|hard, diligently|adv|school|1
뜻|meaning|n|school|1
의미|meaning|n|school|3
번역|translation|n|school|3
설명|explanation|n|school|2
설명하다|to explain|v|school|2
출석|attendance|n|school|3
지각하다|to be late (for class, work)|v|school|2
발표|presentation|n|school|2
발표하다|to give a presentation|v|school|2
외우다|to memorise|v|school|2
일|work, job; day; one|n|work|1
일하다|to work|v|work|1
직업|job, occupation|n|work|1
회사원|office worker|n|work|1
직원|employee, staff|n|work|2
가수|singer|n|work|1
배우|actor|n|work|1
요리사|chef|n|work|2
경찰|police|n|work|2
기자|journalist|n|work|2
작가|writer|n|work|3
화가|painter|n|work|3
운동선수|athlete|n|work|2
은행원|bank clerk|n|work|2
공무원|civil servant|n|work|3
주부|homemaker|n|work|3
아르바이트|part-time job|n|work|1
출근하다|to go to work|v|work|1
퇴근하다|to leave work|v|work|1
회의|meeting|n|work|1
바쁘다|to be busy|a|work|1
월급|monthly salary|n|work|2
취직하다|to get a job|v|work|3
그만두다|to quit|v|work|3
휴일|day off, holiday|n|work|3
면접|job interview|n|work|3
경험|experience|n|work|3
계획|plan|n|work|1
일정|schedule|n|work|3
출장|business trip|n|work|3
서류|documents|n|work|3
취미|hobby|n|hobby|1
영화|film|n|hobby|1
음악|music|n|hobby|1
노래|song|n|hobby|1
노래하다|to sing|v|hobby|1
부르다|to sing; to call|v|hobby|1|르
춤|dance|n|hobby|2
춤을 추다|to dance|x|hobby|2
게임|game|n|hobby|1
등산|hiking|n|hobby|1
등산하다|to go hiking|v|hobby|2
수영|swimming|n|hobby|1
수영하다|to swim|v|hobby|1
축구|football|n|hobby|1
야구|baseball|n|hobby|1
농구|basketball|n|hobby|2
테니스|tennis|n|hobby|2
태권도|taekwondo|n|hobby|2
요가|yoga|n|hobby|3
낚시|fishing|n|hobby|3
캠핑|camping|n|hobby|3
독서|reading (as a hobby)|n|hobby|2
사진|photo|n|hobby|1
사진을 찍다|to take a photo|x|hobby|1
찍다|to take (a photo)|v|hobby|1
그림|picture, painting|n|hobby|1
그리다|to draw|v|hobby|1
산책|walk, stroll|n|hobby|1
산책하다|to go for a walk|v|hobby|1
운동|exercise; sport|n|hobby|1
운동하다|to exercise|v|hobby|1
놀다|to play; to hang out|v|hobby|1
재미있다|to be fun, interesting|a|hobby|1
재미없다|to be boring|a|hobby|1
드라마|TV drama|n|hobby|1
뉴스|news|n|hobby|2
콘서트|concert|n|hobby|2
공연|performance, show|n|hobby|2
전시회|exhibition|n|hobby|3
축제|festival|n|hobby|2
파티|party|n|hobby|2
피아노|piano|n|hobby|2
기타|guitar; others|n|hobby|2
치다|to play (piano, tennis); to hit|v|hobby|1
인터넷|internet|n|hobby|1
모임|gathering, meeting|n|hobby|3
동아리|club (at school)|n|hobby|3
구경|looking around, watching|n|hobby|2
경기|match, game|n|hobby|3
이기다|to win|v|hobby|2
지다|to lose (a game)|v|hobby|2
관심|interest|n|hobby|2
한가하다|to be free, not busy|a|hobby|3
심심하다|to be bored|a|hobby|2
날씨|weather|n|weather|1
계절|season|n|weather|1
봄|spring|n|weather|1
여름|summer|n|weather|1
가을|autumn|n|weather|1
겨울|winter|n|weather|1
비|rain|n|weather|1
바람|wind|n|weather|1
구름|cloud|n|weather|2
하늘|sky|n|weather|1
기온|temperature (of the air)|n|weather|3
온도|temperature|n|weather|3
덥다|to be hot (weather)|a|weather|1|ㅂ
춥다|to be cold (weather)|a|weather|1|ㅂ
따뜻하다|to be warm|a|weather|1
시원하다|to be cool; refreshing|a|weather|1
맑다|to be clear, sunny|a|weather|1
흐리다|to be cloudy|a|weather|1
비가 오다|to rain|x|weather|1
눈이 오다|to snow|x|weather|1
바람이 불다|the wind blows|x|weather|1
불다|to blow|v|weather|2
그치다|to stop (rain)|v|weather|3
쌀쌀하다|to be chilly|a|weather|3
일기 예보|weather forecast|n|weather|2
장마|rainy season|n|weather|3
태풍|typhoon|n|weather|3
단풍|autumn leaves|n|weather|2
우산|umbrella|n|weather|1
꽃|flower|n|nature|1
나무|tree|n|nature|1
풀|grass|n|nature|2
동물|animal|n|nature|1
강아지|puppy|n|nature|1
고양이|cat|n|nature|1
새|bird; new (before a noun)|n|nature|1
물고기|fish (alive)|n|nature|2
소|cow|n|nature|2
돼지|pig|n|nature|2
닭|chicken (the bird)|n|nature|2
토끼|rabbit|n|nature|3
호랑이|tiger|n|nature|3
곰|bear|n|nature|3
사자|lion|n|nature|3
원숭이|monkey|n|nature|3
코끼리|elephant|n|nature|3
자연|nature|n|nature|3
섬|island|n|nature|2
호수|lake|n|nature|3
숲|forest|n|nature|3
돌|stone|n|nature|3
별|star|n|nature|2
환경|environment|n|nature|3
식물|plant|n|nature|3
기분|mood, feeling|n|feel|1
마음|heart, mind|n|feel|1
기쁘다|to be glad|a|feel|1
슬프다|to be sad|a|feel|1
행복하다|to be happy|a|feel|1
즐겁다|to be enjoyable|a|feel|2|ㅂ
화가 나다|to get angry|x|feel|2
무섭다|to be scary; to be scared|a|feel|2|ㅂ
걱정|worry|n|feel|2
걱정하다|to worry|v|feel|1
외롭다|to be lonely|a|feel|3|ㅂ
부럽다|to be envious|a|feel|3|ㅂ
부끄럽다|to be shy, embarrassed|a|feel|3|ㅂ
놀라다|to be surprised|v|feel|2
궁금하다|to be curious, to wonder|a|feel|2
사랑|love|n|feel|1
사랑하다|to love|v|feel|1
좋아하다|to like|v|feel|1
싫어하다|to dislike|v|feel|1
좋다|to be good|a|feel|1
싫다|to be unwelcome; to not want|a|feel|1
마음에 들다|to like (be pleased with)|x|feel|2
힘들다|to be hard, tiring|a|feel|1
괜찮다|to be all right|a|feel|1
고맙다|to be grateful|a|feel|1|ㅂ
미안하다|to be sorry|a|feel|1
반갑다|to be glad (to see someone)|a|feel|1|ㅂ
친절하다|to be kind|a|feel|1
착하다|to be good-natured|a|feel|2
성격|personality|n|feel|2
조용하다|to be quiet|a|feel|1
시끄럽다|to be noisy|a|feel|1|ㅂ
웃다|to laugh, to smile|v|feel|1
울다|to cry|v|feel|1
느끼다|to feel|v|feel|3
믿다|to believe|v|feel|3
원하다|to want|v|feel|3
게으르다|to be lazy|a|feel|3|르
부지런하다|to be hard-working|a|feel|3
옷|clothes|n|clothes|1
입다|to wear (clothes)|v|clothes|1
벗다|to take off|v|clothes|1
신다|to wear (shoes, socks)|v|clothes|2
끼다|to wear (glasses, rings)|v|clothes|3
신발|shoes|n|clothes|1
구두|dress shoes|n|clothes|2
운동화|trainers|n|clothes|1
양말|socks|n|clothes|1
바지|trousers|n|clothes|1
치마|skirt|n|clothes|1
티셔츠|T-shirt|n|clothes|1
셔츠|shirt|n|clothes|2
코트|coat|n|clothes|2
원피스|dress|n|clothes|2
모자|hat|n|clothes|1
안경|glasses|n|clothes|1
장갑|gloves|n|clothes|3
목도리|scarf|n|clothes|3
반지|ring|n|clothes|3
색|colour|n|clothes|1
색깔|colour|n|clothes|1
빨간색|red|n|clothes|1
파란색|blue|n|clothes|1
노란색|yellow|n|clothes|1
초록색|green|n|clothes|1
하얀색|white|n|clothes|1
흰색|white|n|clothes|2
검은색|black|n|clothes|1
회색|grey|n|clothes|2
분홍색|pink|n|clothes|2
보라색|purple|n|clothes|2
갈색|brown|n|clothes|3
빨갛다|to be red|a|clothes|2|ㅎ
파랗다|to be blue|a|clothes|2|ㅎ
노랗다|to be yellow|a|clothes|2|ㅎ
하얗다|to be white|a|clothes|2|ㅎ
까맣다|to be black|a|clothes|3|ㅎ
어울리다|to suit, to go well with|v|clothes|3
전화|telephone; phone call|n|comm|1
전화하다|to phone|v|comm|1
휴대폰|mobile phone|n|comm|1
핸드폰|mobile phone|n|comm|1
전화번호|phone number|n|comm|1
번호|number|n|comm|1
문자|text message|n|comm|2
메시지|message|n|comm|2
이메일|email|n|comm|1
편지|letter|n|comm|1
신문|newspaper|n|comm|2
잡지|magazine|n|comm|3
연락|contact|n|comm|2
연락하다|to contact|v|comm|1
소식|news (of someone)|n|comm|3
초대|invitation|n|comm|2
초대하다|to invite|v|comm|2
약속|appointment, plans; promise|n|comm|1
약속하다|to make plans; to promise|v|comm|2
부탁|favour, request|n|comm|2
부탁하다|to ask a favour|v|comm|2
묻다|to ask|v|comm|2|ㄷ
물어보다|to ask|v|comm|1
이야기|story; talk|n|comm|1
이야기하다|to talk|v|comm|1
얘기|talk (short for 이야기)|n|comm|2
소개|introduction|n|comm|2
소개하다|to introduce|v|comm|1
인사|greeting|n|comm|2
인사하다|to greet|v|comm|2
대화|conversation|n|comm|3
소포|parcel|n|comm|2
택배|parcel delivery|n|comm|3
우표|stamp|n|comm|3
보내다|to send; to spend (time)|v|comm|1
걸다|to hang; to make (a call)|v|comm|2
전화를 걸다|to make a phone call|x|comm|2
노트북|laptop|n|comm|2
카메라|camera|n|comm|3
나쁘다|to be bad|a|desc|1
크다|to be big|a|desc|1
작다|to be small|a|desc|1
길다|to be long|a|desc|1
짧다|to be short|a|desc|1
높다|to be high|a|desc|1
낮다|to be low|a|desc|2
넓다|to be wide, spacious|a|desc|2
좁다|to be narrow, small (space)|a|desc|2
무겁다|to be heavy|a|desc|1|ㅂ
가볍다|to be light|a|desc|1|ㅂ
깨끗하다|to be clean|a|desc|1
더럽다|to be dirty|a|desc|2|ㅂ
편하다|to be comfortable; convenient|a|desc|1
불편하다|to be uncomfortable; inconvenient|a|desc|2
편리하다|to be convenient|a|desc|2
복잡하다|to be complicated; crowded|a|desc|2
간단하다|to be simple|a|desc|2
같다|to be the same|a|desc|1
다르다|to be different|a|desc|1|르
비슷하다|to be similar|a|desc|2
중요하다|to be important|a|desc|2
유명하다|to be famous|a|desc|1
특별하다|to be special|a|desc|3
위험하다|to be dangerous|a|desc|2
안전하다|to be safe|a|desc|3
밝다|to be bright|a|desc|2
어둡다|to be dark|a|desc|2|ㅂ
그렇다|to be so, like that|a|desc|1|ㅎ
이렇다|to be like this|a|desc|2|ㅎ
예쁘다|to be pretty|a|desc|1
아름답다|to be beautiful|a|desc|2|ㅂ
멋있다|to be stylish, cool|a|desc|1
귀엽다|to be cute|a|desc|1|ㅂ
똑똑하다|to be clever|a|desc|2
젊다|to be young|a|desc|2
새롭다|to be new, fresh|a|desc|3|ㅂ
오래되다|to be old (things)|v|desc|2
두껍다|to be thick|a|desc|3|ㅂ
얇다|to be thin|a|desc|3
뚱뚱하다|to be fat|a|desc|3
날씬하다|to be slim|a|desc|3
키가 크다|to be tall|x|desc|1
키가 작다|to be short (in height)|x|desc|1
대단하다|to be great, impressive|a|desc|3
그리고|and|conj|adv|1
그런데|but; by the way|conj|adv|1
그래서|so, therefore|conj|adv|1
그러면|then; in that case|conj|adv|1
그럼|then (casual)|conj|adv|1
하지만|but|conj|adv|1
그러나|however|conj|adv|2
그러니까|so; that is why|conj|adv|2
그래도|even so|conj|adv|2
왜냐하면|because|conj|adv|2
또|again; also|adv|adv|1
다시|again|adv|adv|1
아주|very|adv|adv|1
정말|really|adv|adv|1
진짜|really|adv|adv|1
너무|too; very|adv|adv|1
매우|very|adv|adv|2
꼭|surely; be sure to|adv|adv|1
별로|not very (with a negative)|adv|adv|2
아마|probably|adv|adv|2
혹시|by any chance|adv|adv|2
특히|especially|adv|adv|2
갑자기|suddenly|adv|adv|2
계속|continuously|adv|adv|2
거의|almost|adv|adv|3
잘|well|adv|adv|1
못|cannot; badly|adv|adv|1
빨리|quickly|adv|adv|1
천천히|slowly|adv|adv|1
이제|now (from now on)|adv|adv|1
전혀|not at all|adv|adv|2
금방|soon; in a moment|adv|adv|3
직접|in person, directly|adv|adv|3
서로|each other|adv|adv|2
물론|of course|adv|adv|2
누구|who|pron|q|1
누가|who (as subject)|pron|q|1
무엇|what|pron|q|1
뭐|what (casual)|pron|q|1
무슨|what (kind of)|det|q|1
어느|which|det|q|1
어떤|what kind of|det|q|1
언제|when|pron|q|1
왜|why|adv|q|1
어떻게|how|adv|q|1
어디|where|pron|q|1
어떻다|to be how (what like)|a|q|1|ㅎ
이것|this (thing)|pron|q|1
그것|that (thing)|pron|q|1
저것|that (thing over there)|pron|q|1
이거|this (casual)|pron|q|1
그거|that (casual)|pron|q|1
저거|that over there (casual)|pron|q|1
이|this; tooth; two (Sino-Korean)|det|q|1
그|that; he|det|q|1
이분|this person (honorific)|pron|q|2
그분|that person (honorific)|pron|q|2
아무것도|nothing (with a negative)|pron|q|2
아무도|nobody (with a negative)|pron|q|3
모든|every, all|det|q|2
다른|other, different|det|q|2
여러|several, various|det|q|2
하다|to do|v|verb|1
되다|to become|v|verb|1
만들다|to make|v|verb|1
사용하다|to use|v|verb|2
도와주다|to help|v|verb|1
돕다|to help|v|verb|2|ㅂ
고치다|to fix; to correct|v|verb|2
가지다|to have, to own|v|verb|2
가져가다|to take (along)|v|verb|2
가져오다|to bring|v|verb|2
들다|to hold, to lift; to cost|v|verb|2
보여 주다|to show|x|verb|2
잡다|to catch, to hold|v|verb|2
던지다|to throw|v|verb|3
밀다|to push|v|verb|3
당기다|to pull|v|verb|3
결정하다|to decide|v|verb|3
노력하다|to try hard|v|verb|3
알리다|to let know, to inform|v|verb|3
보이다|to be seen, to be visible|v|verb|2
들리다|to be heard|v|verb|2
잃다|to lose|v|verb|2
떨어지다|to fall; to fail (an exam)|v|verb|2
올라가다|to go up|v|verb|2
내려가다|to go down|v|verb|2
나누다|to share, to divide|v|verb|3
모으다|to collect, to save (money)|v|verb|3
멈추다|to stop|v|verb|3
움직이다|to move|v|verb|3
바뀌다|to change (be changed)|v|verb|3
생기다|to come about; to get (something new)|v|verb|2
싸우다|to fight, to argue|v|verb|2
헤어지다|to break up; to part|v|verb|2
사귀다|to go out with; to make (friends)|v|verb|2
지내다|to get on; to spend (time)|v|verb|2
붙이다|to stick, to attach|v|verb|3
감다|to wash (hair); to close (eyes)|v|verb|3
자르다|to cut|v|verb|3|르
죽다|to die|v|verb|3
태어나다|to be born|v|verb|2
자라다|to grow up|v|verb|3
키우다|to raise (pets, children)|v|verb|2
축하하다|to congratulate|v|verb|2
선물하다|to give as a present|v|verb|2
참다|to put up with|v|verb|3
떠나다|to leave|v|verb|2
지키다|to keep; to protect|v|verb|3
조심하다|to be careful|v|verb|2
잘하다|to be good at|v|verb|1
못하다|to be bad at; to be unable to|v|verb|1
좋아지다|to get better|v|verb|3
`;

export const POS = { n: 'noun', v: 'verb', a: 'adjective', adv: 'adverb', pron: 'pronoun', det: 'determiner', num: 'number', cnt: 'counter', conj: 'connector', int: 'interjection', x: 'expression' };

export const VOCAB = RAW.trim().split('\n').map((line, i) => {
  const [ko, en, pos, topic, level, irr] = line.split('|');
  return { id: ko, ko, en, pos, topic, level: +level, irr: irr || undefined, order: i };
});

export const byId = new Map(VOCAB.map((w) => [w.id, w]));
