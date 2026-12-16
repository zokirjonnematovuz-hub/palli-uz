// palli — Yozish mashg'uloti: mavzular, namuna javoblar va mashqlar banki
// Hammasi statik: tekshiruv brauzerda bajariladi, server/AI xarajati yo'q.

export const LEVELS = [
  { key: 'easy', title: 'Oson', sub: '1급 · oddiy mavzular', ko: '초급' },
  { key: 'mid', title: 'O‘rta', sub: '2급 · kengroq mavzular', ko: '중급' },
  { key: 'topik', title: 'TOPIK II', sub: '쓰기 51–54 · imtihon formati', ko: '51–54' },
];

// style: 'polite' — 해요/합니다 uslubi; 'plain' — -다 uslubi (TOPIK 52–54)
// kw: [{k:[...variantlar], uz:'izoh'}] — mavzu so'zlari tekshiruvi
export const TASKS = [
  /* ---------------- OSON (1급) ---------------- */
  {
    id: 'e-family', lvl: 'easy', type: 'free', ko: '나의 가족', uz: 'Mening oilam', min: 120, max: 300, style: 'polite',
    prompt: 'Oilangiz haqida yozing: oilangizda necha kishi bor, ular kim, nima ish qilishadi va birga nima qilasizlar.',
    kw: [
      { k: ['가족'], uz: 'oila (가족)' },
      { k: ['명'], uz: '… kishi (명)' },
      { k: ['아버지', '어머니', '부모님', '엄마', '아빠'], uz: 'ota-ona' },
      { k: ['있어요', '있습니다'], uz: 'bor (있다)' },
      { k: ['좋아해요', '좋아합니다', '사랑해요', '사랑합니다', '좋아요'], uz: 'yaxshi ko‘raman' },
    ],
    hints: [['우리 가족은 네 명이에요', 'Oilamiz 4 kishidan iborat'], ['N이/가 있어요', '… bor'], ['N은/는 N이에요/예요', '… — …dir'], ['-고', 'va (jumlalarni bog‘lash)'], ['같이 / 함께', 'birga']],
    model: '우리 가족은 네 명이에요. 아버지, 어머니, 저 그리고 여동생이 있어요. 아버지는 회사원이에요. 회사에서 열심히 일해요. 어머니는 선생님이에요. 학교에서 아이들을 가르쳐요. 여동생은 고등학생이고 노래를 잘해요. 저는 대학생이에요. 대학교에서 한국어를 공부해요. 주말에 우리 가족은 같이 공원에 가요. 그리고 저녁에 맛있는 음식을 먹어요. 저는 우리 가족을 정말 사랑해요.',
  },
  {
    id: 'e-intro', lvl: 'easy', type: 'free', ko: '자기소개', uz: 'O‘zim haqimda', min: 120, max: 300, style: 'polite',
    prompt: 'O‘zingizni tanishtiring: ismingiz, qayerdansiz, yoshingiz, nima bilan shug‘ullanasiz va qiziqishlaringiz.',
    kw: [
      { k: ['이름'], uz: 'ism (이름)' },
      { k: ['사람이에요', '사람입니다', '에서 왔어요', '에서 왔습니다'], uz: 'qayerlik ekansiz' },
      { k: ['살이에요', '살입니다', '살'], uz: 'yosh (… 살)' },
      { k: ['취미'], uz: 'qiziqish (취미)' },
      { k: ['공부해요', '공부합니다', '일해요', '일합니다', '학생'], uz: 'nima bilan band ekansiz' },
    ],
    hints: [['제 이름은 …이에요/예요', 'Mening ismim …'], ['저는 우즈베키스탄 사람이에요', 'Men o‘zbekistonlikman'], ['저는 스무 살이에요', 'Men 20 yoshdaman'], ['제 취미는 …이에요/예요', 'Qiziqishim — …'], ['만나서 반갑습니다', 'Tanishganimdan xursandman']],
    model: '안녕하세요? 제 이름은 아지즈예요. 저는 우즈베키스탄 사람이에요. 타슈켄트에서 살아요. 저는 스무 살이에요. 대학교에서 경제학을 공부해요. 제 취미는 축구예요. 주말에 친구들과 같이 축구를 해요. 저는 한국 드라마를 좋아해요. 그래서 한국어를 배워요. 한국에 꼭 가고 싶어요. 만나서 반갑습니다.',
  },
  {
    id: 'e-day', lvl: 'easy', type: 'free', ko: '나의 하루', uz: 'Mening kunim', min: 120, max: 300, style: 'polite',
    prompt: 'Kundalik kun tartibingiz haqida yozing: necha da turasiz, qachon nima qilasiz, kechqurun nima qilasiz.',
    kw: [
      { k: ['아침'], uz: 'ertalab (아침)' },
      { k: ['점심', '저녁'], uz: 'tushlik / kechqurun' },
      { k: ['시에'], uz: 'soat … da (시에)' },
      { k: ['일어나요', '일어납니다'], uz: 'turaman (일어나다)' },
      { k: ['자요', '잡니다'], uz: 'uxlayman (자다)' },
    ],
    hints: [['일곱 시에 일어나요', 'Soat 7 da turaman'], ['-고 나서', '…dan keyin'], ['오전에 / 오후에', 'tushgacha / tushdan keyin'], ['매일', 'har kuni'], ['-지만', 'lekin']],
    model: '저는 매일 아침 일곱 시에 일어나요. 세수를 하고 아침을 먹어요. 여덟 시 반에 버스를 타고 학교에 가요. 오전에는 수업을 들어요. 점심은 친구들과 같이 학교 식당에서 먹어요. 오후에는 도서관에서 한국어를 공부해요. 저녁 여섯 시에 집에 와요. 가족과 같이 저녁을 먹고 텔레비전을 봐요. 밤 열한 시에 자요. 제 하루는 바쁘지만 재미있어요.',
  },
  {
    id: 'e-friend', lvl: 'easy', type: 'free', ko: '나의 친구', uz: 'Mening do‘stim', min: 120, max: 300, style: 'polite',
    prompt: 'Eng yaqin do‘stingiz haqida yozing: u kim, qanday tanishgansiz, tashqi ko‘rinishi va fe’l-atvori, birga nima qilasizlar.',
    kw: [
      { k: ['친구'], uz: 'do‘st (친구)' },
      { k: ['만났어요', '만났습니다', '만나요', '만납니다'], uz: 'uchrashish (만나다)' },
      { k: ['성격'], uz: 'fe’l-atvor (성격)' },
      { k: ['키가', '머리가', '눈이'], uz: 'tashqi ko‘rinish' },
      { k: ['같이', '함께'], uz: 'birga' },
    ],
    hints: [['제 가장 친한 친구는 …', 'Eng yaqin do‘stim …'], ['처음 만났어요', 'ilk bor uchrashdik'], ['성격이 밝아요', 'fe’li ochiq'], ['키가 커요 / 작아요', 'bo‘yi baland / past'], ['자주', 'tez-tez']],
    model: '제 가장 친한 친구는 딜노자예요. 우리는 고등학교 때 처음 만났어요. 딜노자는 키가 크고 머리가 길어요. 성격이 밝고 친절해요. 딜노자는 요리를 아주 잘해요. 우리는 주말에 자주 만나요. 같이 카페에 가서 이야기를 해요. 가끔 영화도 봐요. 제가 힘들 때 딜노자는 항상 저를 도와줘요. 저는 딜노자가 정말 좋아요.',
  },
  {
    id: 'e-room', lvl: 'easy', type: 'free', ko: '내 방', uz: 'Mening xonam', min: 100, max: 300, style: 'polite',
    prompt: 'Xonangizni tasvirlang: xonada nimalar bor, ular qayerda turadi, xonangizda nima qilasiz.',
    kw: [
      { k: ['방'], uz: 'xona (방)' },
      { k: ['있어요', '있습니다'], uz: 'bor (있다)' },
      { k: ['위에', '옆에', '앞에', '아래에', '뒤에', '안에'], uz: 'joylashuv (위/옆/앞…)' },
      { k: ['책상', '침대', '의자', '창문'], uz: 'jihozlar' },
    ],
    hints: [['책상 위에 …이/가 있어요', 'Stol ustida … bor'], ['N 옆에', '… yonida'], ['깨끗해요', 'toza'], ['크지 않지만', 'katta bo‘lmasa ham'], ['-고', 'va']],
    model: '제 방은 크지 않지만 아주 깨끗해요. 방에 창문이 하나 있어요. 창문 옆에 책상과 의자가 있어요. 책상 위에 컴퓨터와 책이 있어요. 침대는 문 옆에 있어요. 벽에 가족 사진이 있어요. 저는 방에서 공부도 하고 음악도 들어요. 저는 제 방을 아주 좋아해요.',
  },

  /* ---------------- O'RTA (2급) ---------------- */
  {
    id: 'm-weekend', lvl: 'mid', type: 'free', ko: '지난 주말', uz: 'O‘tgan dam olish kunlari', min: 200, max: 400, style: 'polite',
    prompt: 'O‘tgan dam olish kunlari nima qildingiz? Qayerga bordingiz, kim bilan, nimalar yoqdi — o‘tgan zamonda yozing.',
    kw: [
      { k: ['주말'], uz: 'dam olish kunlari (주말)' },
      { k: ['토요일', '일요일'], uz: 'shanba / yakshanba' },
      { re: '(았|었|였|했)', uz: 'o‘tgan zamon (-았/었-)' },
      { k: ['재미있었', '즐거웠', '좋았', '행복했'], uz: 'taassurot' },
    ],
    hints: [['-았/었어요', 'o‘tgan zamon'], ['-아서/어서', 'sabab: …gani uchun'], ['-지만', 'lekin'], ['-고 싶어요', '…ni xohlayman'], ['다음 주말에는', 'keyingi dam olish kunlari']],
    model: '지난 주말에 저는 친구와 같이 시장에 갔어요. 토요일 아침에 날씨가 아주 좋았어요. 시장에서 과일과 옷을 샀어요. 사람이 많아서 조금 복잡했지만 재미있었어요. 점심에는 시장 근처 식당에서 플로프를 먹었어요. 정말 맛있었어요. 일요일에는 집에서 쉬었어요. 오전에 청소를 하고 오후에는 한국 드라마를 봤어요. 저녁에는 가족과 함께 이야기를 나눴어요. 바빴지만 즐거운 주말이었어요. 다음 주말에는 공원에 가고 싶어요.',
  },
  {
    id: 'm-hobby', lvl: 'mid', type: 'free', ko: '나의 취미', uz: 'Mening qiziqishim', min: 200, max: 400, style: 'polite',
    prompt: 'Qiziqishingiz haqida yozing: u nima, qachondan boshlagansiz, nega yoqadi va qanchalik tez-tez shug‘ullanasiz.',
    kw: [
      { k: ['취미'], uz: 'qiziqish (취미)' },
      { k: ['때부터', '부터'], uz: 'qachondan beri (-부터)' },
      { k: ['아서', '어서', '때문에', '해서'], uz: 'sabab (-아서 / 때문에)' },
      { k: ['자주', '마다', '매주', '매일', '가끔'], uz: 'qanchalik tez-tez' },
    ],
    hints: [['제 취미는 …기예요', 'Qiziqishim — …ish'], ['그때부터', 'o‘shandan beri'], ['-(으)면', 'agar …sa'], ['스트레스가 풀려요', 'stress yo‘qoladi'], ['앞으로', 'kelajakda']],
    model: '제 취미는 사진 찍기예요. 고등학교 때 아버지께서 카메라를 선물해 주셨어요. 그때부터 사진을 찍기 시작했어요. 저는 주로 자연과 사람들의 모습을 찍어요. 주말마다 카메라를 가지고 공원이나 산에 가요. 사진을 찍으면 마음이 편해지고 스트레스가 풀려요. 그리고 좋은 사진을 친구들에게 보여 주면 기분이 좋아요. 앞으로 사진을 더 잘 찍고 싶어서 사진 수업을 들을 거예요.',
  },
  {
    id: 'm-hometown', lvl: 'mid', type: 'free', ko: '나의 고향', uz: 'Mening ona shahrim', min: 200, max: 400, style: 'polite',
    prompt: 'Ona shahringiz (qishlog‘ingiz) haqida yozing: qayerda, nimasi bilan mashhur, ob-havosi, odamlari va siz uchun nimasi qadrli.',
    kw: [
      { k: ['고향'], uz: 'ona yurt (고향)' },
      { k: ['유명해요', '유명합니다', '유명한'], uz: 'mashhur (유명하다)' },
      { k: ['날씨', '여름', '겨울'], uz: 'ob-havo / fasllar' },
      { k: ['사람들'], uz: 'odamlar' },
    ],
    hints: [['제 고향은 …이에요/예요', 'Ona shahrim — …'], ['N(으)로 유명해요', '… bilan mashhur'], ['N 같은', '… kabi'], ['-때마다', 'har safar … paytda'], ['자랑스러워요', 'faxrlanaman']],
    model: '제 고향은 사마르칸트예요. 사마르칸트는 우즈베키스탄에서 아주 오래된 도시예요. 이곳에는 레기스탄 같은 아름다운 건축물이 많아요. 그래서 매년 많은 관광객이 사마르칸트를 찾아와요. 제 고향은 여름에 아주 덥고 겨울에는 조금 추워요. 사마르칸트의 빵과 플로프는 정말 유명해요. 사람들도 친절하고 따뜻해요. 지금은 타슈켄트에 살지만 방학 때마다 고향에 가요. 저는 제 고향이 자랑스러워요.',
  },
  {
    id: 'm-food', lvl: 'mid', type: 'free', ko: '좋아하는 음식', uz: 'Sevimli taomim', min: 200, max: 400, style: 'polite',
    prompt: 'Eng yoqtirgan taomingiz haqida yozing: u qanday taom, nimadan tayyorlanadi, qachon yeysiz va nega yoqadi.',
    kw: [
      { k: ['음식'], uz: 'taom (음식)' },
      { k: ['으로 만들', '로 만들', '로 만드', '으로 만드', '넣'], uz: 'nimadan tayyorlanadi' },
      { k: ['맛있', '맛이'], uz: 'ta’mi' },
      { k: ['때문에', '아서', '어서', '해서', '그래서'], uz: 'sabab' },
    ],
    hints: [['제가 가장 좋아하는 음식은 …', 'Eng yoqtirgan taomim …'], ['N(으)로 만들어요', '…dan tayyorlanadi'], ['-(으)ㄹ 때마다', 'har safar …ganda'], ['-(으)ㄹ 뿐만 아니라', 'nafaqat …, balki'], ['언젠가', 'qachondir']],
    model: '제가 가장 좋아하는 음식은 플로프예요. 플로프는 쌀, 고기, 당근, 양파로 만드는 우즈베키스탄의 전통 음식이에요. 우리 집에서는 보통 주말이나 명절에 플로프를 만들어요. 어머니께서 만드신 플로프가 제일 맛있어요. 플로프는 맛있을 뿐만 아니라 가족과 친구를 하나로 모아 주는 음식이에요. 그래서 저는 플로프를 먹을 때마다 행복해요. 한국 음식 중에서는 비빔밥을 좋아해요. 언젠가 한국 친구에게 플로프를 만들어 주고 싶어요.',
  },
  {
    id: 'm-korean', lvl: 'mid', type: 'free', ko: '한국어를 배우는 이유', uz: 'Nega koreys tilini o‘rganaman', min: 200, max: 400, style: 'polite',
    prompt: 'Koreys tilini nega o‘rganayotganingizni yozing: qachon boshlagansiz, sababi, nimasi qiyin va maqsadingiz.',
    kw: [
      { k: ['한국어'], uz: 'koreys tili (한국어)' },
      { k: ['고 있어요', '고 있습니다'], uz: 'davomiylik (-고 있다)' },
      { k: ['어려워요', '어렵', '힘들'], uz: 'qiyinchilik' },
      { k: ['싶어요', '싶습니다', '거예요', '것입니다'], uz: 'maqsad / reja' },
    ],
    hints: [['-부터 …고 있어요', '…dan beri …yapman'], ['-아서/어서', 'sabab'], ['하지만', 'biroq'], ['-(으)면 -(으)ㄹ 수 있을 거예요', '…sa, … qila olaman'], ['꾸준히', 'muntazam']],
    model: '저는 일 년 전부터 한국어를 배우고 있어요. 처음에는 한국 드라마와 노래를 좋아해서 한국어를 시작했어요. 지금은 한국 대학교에서 공부하고 싶어서 열심히 배우고 있어요. 한국어는 문법이 우즈베크어와 비슷해서 배우기 쉬운 부분도 있어요. 하지만 발음과 높임말은 아직 어려워요. 저는 매일 단어를 외우고 한국 친구와 이야기를 해요. 올해 TOPIK 시험에서 3급을 받고 싶어요. 꾸준히 노력하면 꼭 할 수 있을 거예요.',
  },

  /* ---------------- TOPIK II 쓰기 51–54 ---------------- */
  {
    id: 't51-bike', lvl: 'topik', type: 'blank', n: 51, ko: '51번 · 중고 물건 팝니다', uz: 'E’londagi bo‘sh joylar', style: 'polite',
    prompt: '다음 글의 ㉠과 ㉡에 알맞은 말을 각각 쓰십시오. (10점) — E’lon uslubiga mos (-습니다) qisqa jumla yozing.',
    passage: '<중고 물건 팝니다>\n제가 일 년 동안 사용한 자전거를 팔려고 합니다.\n거의 타지 않아서 아주 깨끗합니다.\n그런데 제가 다음 달에 이사를 ( ㉠ ).\n그래서 자전거를 가지고 갈 수 없습니다.\n자전거를 사고 싶은 분은 저에게 ( ㉡ ).\n제 전화번호는 010-1234-5678입니다.',
    blanks: [
      { ok: ['가게 되었습니다', '가게 됐습니다', '하게 되었습니다', '하게 됐습니다', '가야 합니다', '해야 합니다', '갑니다', '합니다'], keys: [['게 되었', '게 됐', '야 합니다', '갑니다', '합니다', '야 됩니다']], model: '가게 되었습니다' },
      { ok: ['연락해 주십시오', '연락해 주세요', '연락 주십시오', '연락 주세요', '전화해 주십시오', '전화해 주세요', '전화 주십시오', '전화 주세요', '연락하십시오', '전화하십시오'], keys: [['연락', '전화']], model: '연락해 주십시오' },
    ],
    hints: [['-게 되었습니다', '…ga to‘g‘ri keldi (o‘zgarish)'], ['-아/어 주십시오', 'iltimos, … qiling (rasmiy)'], ['Blank uslubi = matn uslubi', 'Matn -습니다 bilan yozilgan']],
  },
  {
    id: 't51-library', lvl: 'topik', type: 'blank', n: 51, ko: '51번 · 도서관 이용 안내', uz: 'Kutubxona e’loni', style: 'polite',
    prompt: '다음 글의 ㉠과 ㉡에 알맞은 말을 각각 쓰십시오. (10점) — E’lon uslubiga mos (-습니다) qisqa jumla yozing.',
    passage: '<도서관 이용 안내>\n우리 도서관은 시민 여러분 누구나 이용할 수 있습니다.\n책은 한 번에 다섯 권까지 ( ㉠ ).\n빌린 책은 2주 안에 돌려주셔야 합니다.\n만약 반납일까지 책을 다 읽지 못했으면\n홈페이지에서 반납일을 ( ㉡ ).\n감사합니다.',
    blanks: [
      { ok: ['빌릴 수 있습니다', '빌려 갈 수 있습니다', '대출할 수 있습니다', '빌려 가실 수 있습니다', '빌리실 수 있습니다', '대출하실 수 있습니다'], keys: [['빌릴', '빌려', '빌리실', '대출']], model: '빌릴 수 있습니다' },
      { ok: ['연장할 수 있습니다', '연장하실 수 있습니다', '연장해 주십시오', '연장하십시오', '연장하시면 됩니다', '미룰 수 있습니다', '늦출 수 있습니다'], keys: [['연장', '미루', '미룰', '늦추', '늦출']], model: '연장하실 수 있습니다' },
    ],
    hints: [['-(으)ㄹ 수 있습니다', '… mumkin'], ['연장하다', 'muddatni uzaytirmoq'], ['빌리다 / 대출하다', 'qarzga olmoq (kitob)']],
  },
  {
    id: 't52-smile', lvl: 'topik', type: 'blank', n: 52, ko: '52번 · 웃음과 뇌', uz: 'Ilmiy matndagi bo‘sh joylar', style: 'plain',
    prompt: '다음 글의 ㉠과 ㉡에 알맞은 말을 각각 쓰십시오. (10점) — Matn -다 uslubida: javob ham -다 bilan tugasin.',
    passage: '사람들은 보통 기분이 좋을 때 웃는다고 생각한다. 그러나 연구에 따르면 억지로 웃어도 기분이 좋아질 수 있다고 한다. 우리의 뇌는 진짜 웃음과 억지 웃음을 잘 ( ㉠ ). 그래서 억지로 웃어도 뇌는 우리가 기분이 좋다고 생각한다. 따라서 힘들고 우울할 때일수록 ( ㉡ ).',
    blanks: [
      { ok: ['구별하지 못한다', '구분하지 못한다', '구별하지 못하기 때문이다', '구분하지 못하기 때문이다', '구별할 수 없다', '구분할 수 없다', '구별하지 못하는 것이다'], keys: [['구별', '구분'], ['못', '없']], model: '구별하지 못한다' },
      { ok: ['억지로라도 웃는 것이 좋다', '일부러 웃는 것이 좋다', '억지로라도 웃어 보는 것이 좋다', '웃으려고 노력하는 것이 좋다', '억지로라도 웃는 것이 도움이 된다', '억지로라도 웃어야 한다', '웃는 것이 좋다'], keys: [['웃'], ['좋다', '필요하다', '도움', '노력', '야 한다']], model: '억지로라도 웃는 것이 좋다' },
    ],
    hints: [['-지 못한다', '… qila olmaydi'], ['-는 것이 좋다', '… qilgan ma’qul'], ['억지로라도', 'majburan bo‘lsa ham']],
  },
  {
    id: 't52-plant', lvl: 'topik', type: 'blank', n: 52, ko: '52번 · 식물에 물 주기', uz: 'Izoh matnidagi bo‘sh joylar', style: 'plain',
    prompt: '다음 글의 ㉠과 ㉡에 알맞은 말을 각각 쓰십시오. (10점) — Matn -다 uslubida: javob ham -다 bilan tugasin.',
    passage: '식물을 키우는 사람들 중에는 물을 너무 자주 주는 사람이 많다. 식물에게 물이 꼭 필요하지만 물을 너무 많이 주면 오히려 뿌리가 ( ㉠ ). 그러므로 물을 주기 전에 흙을 손으로 만져 보는 것이 좋다. 흙이 아직 젖어 있다면 ( ㉡ ).',
    blanks: [
      { ok: ['썩을 수 있다', '썩는다', '썩게 된다', '썩어 버린다', '썩기 쉽다', '상할 수 있다'], keys: [['썩', '상하', '상할']], model: '썩을 수 있다' },
      { ok: ['물을 주지 않아도 된다', '물을 줄 필요가 없다', '물을 주지 않는 것이 좋다', '물을 주지 말아야 한다', '며칠 기다리는 것이 좋다', '물을 주지 않는다'], keys: [['물', '기다리'], ['않', '없', '말', '기다리']], model: '물을 주지 않아도 된다' },
    ],
    hints: [['-(으)ㄹ 수 있다', '… bo‘lishi mumkin'], ['-지 않아도 된다', '… qilmasa ham bo‘ladi'], ['-(으)ㄹ 필요가 없다', '… shart emas']],
  },
  {
    id: 't53-leisure', lvl: 'topik', type: 'free', n: 53, ko: '53번 · 20대의 여가 활동', uz: 'Jadval tavsifi (200–300 belgi)', min: 200, max: 300, style: 'plain',
    prompt: '다음은 ‘20대 남녀의 여가 활동’에 대한 조사 결과이다. 이 내용을 200~300자의 글로 쓰십시오. 단, 글의 제목은 쓰지 마십시오. (30점)',
    data: {
      title: '조사 기관: 청년연구소 · 대상: 20대 남녀 1,000명 · “여가 시간에 주로 하는 활동”',
      head: ['활동', '남자', '여자'],
      rows: [['운동', '40%', '20%'], ['영상 시청', '30%', '35%'], ['독서', '10%', '25%'], ['기타', '20%', '20%']],
    },
    nums: ['40', '30', '35', '10', '25', '20'],
    kw: [
      { k: ['조사'], uz: 'so‘rovnoma (조사하였다)' },
      { k: ['결과'], uz: 'natija (조사 결과)' },
      { k: ['나타났', '나타난'], uz: '“…ekani ma’lum bo‘ldi” (나타났다)' },
      { k: ['반면', '이에 비해', '와 달리', '과 달리'], uz: 'taqqoslash (반면에)' },
      { k: ['가장'], uz: 'eng (가장 높았다)' },
    ],
    hints: [['N을/를 대상으로 조사하였다', '… o‘rtasida so‘rov o‘tkazildi'], ['N이/가 N%로 가장 높게 나타났다', '… N% bilan eng yuqori'], ['그다음으로', 'undan keyin'], ['반면(에)', 'aksincha'], ['이를 통해 …을/를 알 수 있다', 'bundan … ekanini bilish mumkin']],
    model: '청년연구소에서 20대 남녀 1,000명을 대상으로 여가 시간에 주로 하는 활동에 대해 조사하였다. 조사 결과 남자는 ‘운동’이 40%로 가장 높게 나타났고, 그다음으로 ‘영상 시청’이 30%, ‘독서’가 10%였다. 반면 여자는 ‘영상 시청’이 35%로 가장 많았으며, ‘독서’가 25%, ‘운동’이 20%로 뒤를 이었다. 이를 통해 남자는 몸을 움직이는 활동을, 여자는 실내에서 하는 활동을 더 선호한다는 것을 알 수 있다.',
  },
  {
    id: 't53-learners', lvl: 'topik', type: 'free', n: 53, ko: '53번 · 한국어 학습자 수 변화', uz: 'O‘zgarish, sabab, prognoz (200–300 belgi)', min: 200, max: 300, style: 'plain',
    prompt: '다음은 ‘우즈베키스탄의 한국어 학습자 수 변화’에 대한 자료이다. 이 내용을 200~300자의 글로 쓰십시오. 단, 글의 제목은 쓰지 마십시오. (30점) — Ma’lumotlar mashq uchun to‘qilgan.',
    data: {
      title: '한국어 학습자 수 (명) · 원인 · 전망',
      head: ['연도', '학습자 수'],
      rows: [['2015년', '5천 명'], ['2020년', '1만 2천 명'], ['2025년', '3만 명'], ['원인', '한류의 인기 · 한국 기업 진출 · 유학생 증가'], ['전망', '2030년 5만 명 예상']],
    },
    nums: ['5천', '1만2천', '3만', '5만', '2015', '2025', '2030'],
    kw: [
      { k: ['증가', '늘어'], uz: 'ko‘payish (증가하였다)' },
      { k: ['원인', '이유', '때문'], uz: 'sabab (원인으로는)' },
      { k: ['첫째', '먼저'], uz: 'sanab o‘tish (첫째, 둘째)' },
      { k: ['전망', '예상'], uz: 'prognoz (전망된다)' },
    ],
    hints: [['N에서 N(으)로 증가하였다', '…dan …ga ko‘paydi'], ['N 사이에 약 N배', '… ichida taxminan … barobar'], ['이러한 변화의 원인으로는 …을/를 들 수 있다', 'bu o‘zgarish sabablari sifatida …'], ['-(으)ㄹ 것으로 전망된다', '… bo‘lishi kutilmoqda']],
    model: '우즈베키스탄의 한국어 학습자 수는 2015년 5천 명에서 2020년 1만 2천 명, 2025년에는 3만 명으로 10년 사이에 약 6배 증가하였다. 이러한 변화의 원인으로는 첫째, 한류의 인기를 들 수 있다. 둘째, 한국 기업이 우즈베키스탄에 많이 진출하였고, 셋째, 한국으로 유학을 가는 학생이 늘어났기 때문이다. 이러한 추세가 계속된다면 2030년에는 학습자 수가 5만 명에 이를 것으로 전망된다.',
  },
  {
    id: 't54-sns', lvl: 'topik', type: 'free', n: 54, ko: '54번 · SNS 사용의 영향', uz: 'Fikr-mulohaza insho (600–700 belgi)', min: 600, max: 700, style: 'plain', paras: 3,
    prompt: '현대 사회에서 SNS 사용이 크게 늘었다. SNS는 우리 생활에 긍정적인 영향과 부정적인 영향을 함께 준다. 아래의 내용을 중심으로 ‘SNS 사용의 영향’에 대한 자신의 생각을 600~700자로 쓰라. 단, 문제를 그대로 옮겨 쓰지 마시오. (50점)',
    guide: ['SNS의 긍정적인 영향은 무엇인가?', 'SNS의 부정적인 영향은 무엇인가?', 'SNS를 바르게 사용하기 위해 어떤 노력이 필요한가?'],
    kw: [
      { k: ['긍정', '장점', '좋은 점'], uz: '1-savol: ijobiy ta’sir' },
      { k: ['부정', '단점', '문제'], uz: '2-savol: salbiy ta’sir' },
      { k: ['노력', '방법', '필요하다', '해야 한다'], uz: '3-savol: qanday harakat kerak' },
      { k: ['첫째', '먼저', '우선'], uz: 'tartibli bayon (첫째, 둘째)' },
      { k: ['따라서', '그러므로', '결론적으로', '이처럼'], uz: 'xulosa bog‘lovchisi' },
    ],
    hints: [['먼저/첫째 … 둘째 …', 'birinchidan … ikkinchidan …'], ['그러나 …도 있다', 'biroq … ham bor'], ['-(으)ㄹ 수 있다', '… mumkin'], ['따라서 …기 위해서는 …아/어야 한다', 'shuning uchun … uchun … kerak'], ['-다면 …(으)ㄹ 것이다', 'agar … bo‘lsa, … bo‘ladi']],
    model: '오늘날 많은 사람들이 SNS를 통해 정보를 얻고 다른 사람과 소통한다. SNS는 우리의 생활을 편리하게 만들었지만 동시에 여러 가지 문제도 가져왔다.\n먼저 SNS의 긍정적인 영향은 다음과 같다. 첫째, 시간과 장소에 상관없이 다른 사람과 쉽게 소통할 수 있다. 멀리 사는 가족이나 친구와도 사진과 소식을 바로 나눌 수 있다. 둘째, 새로운 정보를 빠르게 얻을 수 있다. 뉴스나 생활에 필요한 정보를 누구나 쉽게 찾아볼 수 있다. 또한 SNS를 활용하여 자신의 재능을 알리거나 작은 가게를 홍보하는 등 새로운 경제적 기회를 얻는 사람도 많아졌다.\n그러나 SNS에는 부정적인 영향도 있다. 확인되지 않은 잘못된 정보가 빠르게 퍼질 수 있고, 개인 정보가 노출되어 피해를 입는 경우도 있다. 또한 SNS를 지나치게 오래 사용하면 공부나 일에 집중하기 어렵고, 다른 사람의 삶과 자신을 비교하며 우울함을 느끼기도 한다.\n따라서 SNS를 바르게 사용하기 위해서는 개인과 사회의 노력이 함께 필요하다. 개인은 사용 시간을 스스로 정하고, 정보를 공유하기 전에 사실인지 확인하는 습관을 가져야 한다. 사회는 올바른 SNS 사용 방법에 대한 교육을 제공해야 한다. 이러한 노력이 있다면 SNS는 우리 삶을 더욱 풍요롭게 만드는 도구가 될 것이다.',
  },
  {
    id: 't54-lang', lvl: 'topik', type: 'free', n: 54, ko: '54번 · 외국어 학습', uz: 'Fikr-mulohaza insho (600–700 belgi)', min: 600, max: 700, style: 'plain', paras: 3,
    prompt: '세계화 시대에 외국어 능력의 중요성이 커지고 있다. 아래의 내용을 중심으로 ‘외국어 학습의 필요성과 효과적인 학습 방법’에 대한 자신의 생각을 600~700자로 쓰라. 단, 문제를 그대로 옮겨 쓰지 마시오. (50점)',
    guide: ['외국어 학습이 필요한 이유는 무엇인가?', '외국어를 배울 때 어려운 점은 무엇인가?', '외국어를 효과적으로 배우는 방법은 무엇인가?'],
    kw: [
      { k: ['이유', '필요', '때문'], uz: '1-savol: nega kerak' },
      { k: ['어렵', '어려운', '힘들', '쉽지 않'], uz: '2-savol: qiyinchiliklar' },
      { k: ['방법', '효과적'], uz: '3-savol: samarali usullar' },
      { k: ['첫째', '먼저', '우선'], uz: 'tartibli bayon (첫째, 둘째)' },
      { k: ['따라서', '그러므로', '결론적으로', '이처럼'], uz: 'xulosa bog‘lovchisi' },
    ],
    hints: [['-(으)면서', '…gan sari / …ar ekan'], ['-는 데 도움이 된다', '…ga yordam beradi'], ['-기 위해서는', '… uchun'], ['우선 … 그리고 … 마지막으로', 'avvalo … va … nihoyat'], ['-(으)ㄹ 것이다', '… bo‘ladi (xulosa)']],
    model: '세계화로 인해 국가 간의 교류가 활발해지면서 외국어 능력은 현대인에게 꼭 필요한 능력이 되었다.\n외국어 학습이 필요한 이유는 다음과 같다. 첫째, 외국어를 할 줄 알면 취업이나 유학 등 더 많은 기회를 얻을 수 있다. 둘째, 외국어를 통해 다른 나라의 문화와 사고방식을 이해할 수 있다. 이는 세계 여러 나라 사람들과 교류하는 데 큰 도움이 된다. 셋째, 새로운 언어를 배우는 과정은 기억력과 집중력을 높여 두뇌 발달에도 좋은 영향을 준다.\n하지만 외국어를 배우는 것은 쉽지 않다. 모국어와 다른 문법과 발음에 익숙해지는 데 오랜 시간이 걸린다. 특히 혼자 공부하는 경우에는 자신의 실력을 객관적으로 확인하기 어렵다. 또한 배운 내용을 실제로 사용할 기회가 부족하여 쉽게 잊어버리거나 흥미를 잃기도 한다.\n따라서 외국어를 효과적으로 배우기 위해서는 다음과 같은 방법이 필요하다. 우선 매일 조금씩이라도 꾸준히 공부하는 습관을 들여야 한다. 그리고 드라마나 노래 등 자신이 좋아하는 콘텐츠를 활용하면 흥미를 잃지 않고 공부할 수 있다. 마지막으로 원어민 친구를 사귀거나 언어 교환 모임에 참여하여 배운 것을 직접 사용해 보는 것이 좋다. 이러한 노력을 꾸준히 이어 간다면 누구나 외국어를 잘할 수 있을 것이다.',
  },
];

// Xato turiga qarab mustahkamlash mashqlari (bepul, statik)
export const DRILLS = {
  particle: [
    { q: '책(  ) 읽어요.', o: ['을', '를'], a: 0, why: '책 — undosh bilan tugaydi → 을' },
    { q: '친구(  ) 만나요.', o: ['을', '를'], a: 1, why: '친구 — unli bilan tugaydi → 를' },
    { q: '커피(  ) 마셔요.', o: ['을', '를'], a: 1, why: '커피 — unli bilan tugaydi → 를' },
    { q: '저(  ) 학생이에요.', o: ['은', '는'], a: 1, why: '저 — unli bilan tugaydi → 는' },
    { q: '동생(  ) 고등학생이에요.', o: ['은', '는'], a: 0, why: '동생 — undosh (ㅇ) bilan tugaydi → 은' },
    { q: '빵(  ) 먹었어요.', o: ['을', '를'], a: 0, why: '빵 — undosh bilan tugaydi → 을' },
  ],
  copula: [
    { q: '저는 학생(  ).', o: ['이에요', '예요'], a: 0, why: 'Undosh bilan tugagan ot → 이에요' },
    { q: '제 친구는 의사(  ).', o: ['이에요', '예요'], a: 1, why: 'Unli bilan tugagan ot → 예요' },
    { q: '이것은 사과(  ).', o: ['이에요', '예요'], a: 1, why: '사과 — unli bilan tugaydi → 예요' },
    { q: '우리 집은 서울(  ).', o: ['이에요', '예요'], a: 0, why: '서울 — undosh (ㄹ) bilan tugaydi → 이에요' },
  ],
  spacing: [
    { q: 'Qaysi yozuv to‘g‘ri?', o: ['동생이 한 명 있어요.', '동생이 한명 있어요.'], a: 0, why: 'Son va hisob so‘zi (명, 개, 살…) ajratib yoziladi.' },
    { q: 'Qaysi yozuv to‘g‘ri?', o: ['저는 학생입니다.', '저는 학생 입니다.'], a: 0, why: '입니다 / 이에요 otga qo‘shib yoziladi.' },
    { q: 'Qaysi yozuv to‘g‘ri?', o: ['친구 를 만나요.', '친구를 만나요.'], a: 1, why: 'Kelishik qo‘shimchasi (을/를, 은/는…) so‘zga qo‘shib yoziladi.' },
    { q: 'Qaysi yozuv to‘g‘ri?', o: ['사과 두 개를 샀어요.', '사과 두개를 샀어요.'], a: 0, why: '두 개 — son va hisob so‘zi ajratiladi.' },
    { q: 'Qaysi yozuv to‘g‘ri?', o: ['오늘은 안 가요.', '오늘은 안가요.'], a: 0, why: 'Inkor 안 fe’ldan ajratib yoziladi: 안 가요.' },
  ],
  spelling: [
    { q: 'To‘g‘ri imloni tanlang', o: ['먹습니다', '먹읍니다'], a: 0, why: 'Hozirgi imlo: -습니다 (-읍니다 eskirgan).' },
    { q: 'To‘g‘ri imloni tanlang', o: ['할게요', '할께요'], a: 0, why: '-(으)ㄹ게요 “게” bilan yoziladi.' },
    { q: 'To‘g‘ri imloni tanlang', o: ['돼요', '되요'], a: 0, why: '되다 + 어요 = 되어요 → 돼요.' },
    { q: 'To‘g‘ri imloni tanlang', o: ['며칠', '몇일'], a: 0, why: '“Necha kun” — 며칠 deb yoziladi.' },
    { q: 'To‘g‘ri imloni tanlang', o: ['오랜만에', '오랫만에'], a: 0, why: '오랜만 — “오래간만”ning qisqasi.' },
    { q: 'To‘g‘ri imloni tanlang', o: ['깨끗이', '깨끗히'], a: 0, why: '깨끗하다 → 깨끗이 (ㅅ bilan tugagan o‘zakdan keyin -이).' },
  ],
  stylePolite: [
    { q: '“학생이다” → 해요 uslubi', o: ['학생이에요', '학생이다', '학생이야'], a: 0, why: 'Hurmat uslubida -이에요/예요.' },
    { q: '“갔다” → 해요 uslubi', o: ['갔어요', '갔다요', '가요'], a: 0, why: 'O‘tgan zamon: -았어요.' },
    { q: '“먹는다” → 합니다 uslubi', o: ['먹습니다', '먹읍니다', '먹어요'], a: 0, why: 'Rasmiy uslub: -습니다.' },
    { q: '“재미있다” → 해요 uslubi', o: ['재미있어요', '재미있다', '재미있음'], a: 0, why: '있다 + 어요 → 있어요.' },
  ],
  stylePlain: [
    { q: '“증가했습니다” → -다 uslubi', o: ['증가했다', '증가했어요', '증가하다'], a: 0, why: 'TOPIK 53/54 da -다: 증가했다 (yoki 증가하였다).' },
    { q: '“중요해요” → -다 uslubi', o: ['중요하다', '중요한다', '중요합니다'], a: 0, why: 'Sifat (형용사) -다 shaklida o‘zgarmaydi: 중요하다.' },
    { q: '“생각합니다” → -다 uslubi', o: ['생각한다', '생각하다', '생각해요'], a: 0, why: 'Fe’l hozirgi zamonda: -ㄴ다/는다 → 생각한다.' },
    { q: '“늘어나고 있어요” → -다 uslubi', o: ['늘어나고 있다', '늘어나고 있어', '늘어나요'], a: 0, why: '-고 있다.' },
    { q: '“필요합니다” → -다 uslubi', o: ['필요하다', '필요한다', '필요해'], a: 0, why: 'Sifat: 필요하다.' },
  ],
  connect: [
    { q: '아침을 먹었어요. 학교에 갔어요. → bitta jumla', o: ['아침을 먹고 학교에 갔어요.', '아침을 먹지만 학교에 갔어요.'], a: 0, why: '-고 — ketma-ket harakatlar.' },
    { q: '비가 왔어요. 집에 있었어요. → bitta jumla', o: ['비가 와서 집에 있었어요.', '비가 오고 집에 있었어요.'], a: 0, why: '-아서/어서 — sabab.' },
    { q: '한국어는 어려워요. 재미있어요. → bitta jumla', o: ['한국어는 어렵지만 재미있어요.', '한국어는 어려워서 재미있어요.'], a: 0, why: '-지만 — qarama-qarshilik.' },
    { q: '시간이 있어요. 영화를 봐요. → bitta jumla', o: ['시간이 있으면 영화를 봐요.', '시간이 있지만 영화를 봐요.'], a: 0, why: '-(으)면 — shart.' },
  ],
  topik: [
    { q: 'Qarama-qarshi fikr kiritish uchun', o: ['반면에', '그래서', '그리고'], a: 0, why: '반면에 — “aksincha”.' },
    { q: 'Xulosa uchun', o: ['따라서', '첫째', '예를 들면'], a: 0, why: '따라서 — “shuning uchun / demak”.' },
    { q: 'Misol keltirish uchun', o: ['예를 들어', '그러나', '결국'], a: 0, why: '예를 들어 — “masalan”.' },
    { q: '“So‘rov natijasiga ko‘ra”', o: ['조사 결과에 따르면', '조사 결과 때문에', '조사 결과처럼'], a: 0, why: '-에 따르면 — “…ga ko‘ra”.' },
    { q: '“…ni tashkil qildi” (ulush)', o: ['차지했다', '나타났다', '늘었다'], a: 0, why: '차지하다 — ulushni bildiradi.' },
  ],
};
