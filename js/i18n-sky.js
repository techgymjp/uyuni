// 「空を歩く」だけの文言。共通のボタンは i18n.js を使う。
const KEYS = ['title', 'desc', 'hint', 'how1', 'how1pc', 'how2', 'how3', 'best', 'record', 'shareText', 'again'];
const RAW = {
ja: ['空を歩く：ウユニ塩湖', '空と水面、2つの世界を一瞬で入れ替わりながら走る。鏡の塩湖で遊ぶ、指1本のゲーム', 'タップで、上と下が入れ替わる', '画面をタップすると、水の上と、鏡の中が入れ替わります。', 'クリックかスペースキーで、水の上と、鏡の中が入れ替わります。', 'サボテンや塩の山は、どちらか片方の世界にしかありません。ない方を走ります。', '星を10個集めると、1回だけぶつかっても平気になります。', '最高', '新記録！', 'ウユニ塩湖の空を{n}m歩いた！', 'もう一度'],
en: ['Walk on the Sky: Uyuni', 'Run across a mirror lake, flipping between two worlds in an instant. A one-finger game.', 'Tap to swap above and below', 'Tap the screen to swap between the lake surface and the world in the mirror.', 'Click or press Space to swap between the lake surface and the world in the mirror.', 'Each cactus or salt pile exists in only one of the two worlds. Run in the other one.', 'Collect 10 stars to survive one crash.', 'Best', 'New record!', 'I walked {n} m on the sky at Uyuni!', 'Play again'],
es: ['Camina por el cielo: Uyuni', 'Corre por un lago espejo y cambia de mundo en un instante. Un juego para un solo dedo.', 'Toca para cambiar entre arriba y abajo', 'Toca la pantalla para cambiar entre la superficie del lago y el mundo del espejo.', 'Haz clic o pulsa Espacio para cambiar entre la superficie del lago y el mundo del espejo.', 'Cada cactus o montón de sal existe solo en uno de los dos mundos. Corre por el otro.', 'Reúne 10 estrellas para resistir un choque.', 'Récord', '¡Nuevo récord!', '¡Caminé {n} m por el cielo en Uyuni!', 'Jugar otra vez'],
pt: ['Caminhe no céu: Uyuni', 'Corra por um lago espelhado e troque de mundo num instante. Um jogo para um dedo só.', 'Toque para trocar entre cima e baixo', 'Toque na tela para trocar entre a superfície do lago e o mundo do espelho.', 'Clique ou aperte Espaço para trocar entre a superfície do lago e o mundo do espelho.', 'Cada cacto ou monte de sal existe em apenas um dos dois mundos. Corra pelo outro.', 'Junte 10 estrelas para resistir a uma batida.', 'Recorde', 'Novo recorde!', 'Caminhei {n} m no céu em Uyuni!', 'Jogar de novo'],
de: ['Über den Himmel laufen: Uyuni', 'Lauf über einen Spiegelsee und wechsle blitzschnell zwischen zwei Welten. Ein Spiel für einen Finger.', 'Tippe, um oben und unten zu tauschen', 'Tippe auf den Bildschirm, um zwischen der Wasseroberfläche und der Spiegelwelt zu wechseln.', 'Klicke oder drücke die Leertaste, um zwischen der Wasseroberfläche und der Spiegelwelt zu wechseln.', 'Jeder Kaktus und jeder Salzhaufen steht nur in einer der beiden Welten. Lauf in der anderen.', 'Mit 10 Sternen überstehst du einen Zusammenstoß.', 'Rekord', 'Neuer Rekord!', 'Ich bin in Uyuni {n} m über den Himmel gelaufen!', 'Noch einmal'],
fr: ['Marcher sur le ciel : Uyuni', 'Courez sur un lac miroir et changez de monde en un instant. Un jeu à un seul doigt.', 'Touchez pour échanger le haut et le bas', 'Touchez l’écran pour passer de la surface du lac au monde du miroir, et inversement.', 'Cliquez ou appuyez sur Espace pour passer de la surface du lac au monde du miroir, et inversement.', 'Chaque cactus ou tas de sel n’existe que dans un seul des deux mondes. Courez dans l’autre.', 'Ramassez 10 étoiles pour résister à un choc.', 'Record', 'Nouveau record !', 'J’ai marché {n} m sur le ciel à Uyuni !', 'Rejouer'],
it: ['Camminare sul cielo: Uyuni', 'Corri su un lago specchio e cambia mondo in un istante. Un gioco per un solo dito.', 'Tocca per scambiare sopra e sotto', 'Tocca lo schermo per passare dalla superficie del lago al mondo nello specchio e viceversa.', 'Fai clic o premi Spazio per passare dalla superficie del lago al mondo nello specchio e viceversa.', 'Ogni cactus o mucchio di sale esiste in uno solo dei due mondi. Corri nell’altro.', 'Raccogli 10 stelle per resistere a uno scontro.', 'Record', 'Nuovo record!', 'Ho camminato per {n} m sul cielo a Uyuni!', 'Gioca ancora'],
ko: ['하늘을 걷다: 우유니', '거울 호수를 달리며 두 세계를 순식간에 오가는, 손가락 하나로 즐기는 게임', '탭하면 위와 아래가 바뀝니다', '화면을 탭하면 물 위와 거울 속이 서로 바뀝니다.', '클릭하거나 스페이스 키를 누르면 물 위와 거울 속이 서로 바뀝니다.', '선인장과 소금 더미는 둘 중 한쪽 세계에만 있습니다. 없는 쪽으로 달리세요.', '별 10개를 모으면 한 번은 부딪혀도 괜찮습니다.', '최고', '신기록!', '우유니의 하늘을 {n}m 걸었어요!', '다시 하기'],
'zh-Hant': ['漫步天空：烏尤尼', '在鏡面湖上奔跑，瞬間切換兩個世界。只用一根手指的遊戲', '點一下，上下交換', '點一下螢幕，就能在水面上與鏡中世界之間切換。', '按一下滑鼠或空白鍵，就能在水面上與鏡中世界之間切換。', '仙人掌和鹽堆只存在於其中一個世界。請跑在沒有障礙的那一邊。', '收集10顆星星，就能承受一次碰撞。', '最佳', '新紀錄！', '我在烏尤尼的天空走了{n}公尺！', '再玩一次'],
id: ['Berjalan di Langit: Uyuni', 'Berlari di danau cermin dan berpindah antara dua dunia dalam sekejap. Game satu jari.', 'Ketuk untuk menukar atas dan bawah', 'Ketuk layar untuk berpindah antara permukaan danau dan dunia di dalam cermin.', 'Klik atau tekan Spasi untuk berpindah antara permukaan danau dan dunia di dalam cermin.', 'Setiap kaktus atau gundukan garam hanya ada di salah satu dunia. Berlarilah di dunia yang lain.', 'Kumpulkan 10 bintang untuk bertahan dari satu tabrakan.', 'Terbaik', 'Rekor baru!', 'Aku berjalan {n} m di langit Uyuni!', 'Main lagi'],
ru: ['Прогулка по небу: Уюни', 'Бегите по зеркальному озеру и мгновенно переходите из мира в мир. Игра для одного пальца.', 'Коснитесь, чтобы поменять верх и низ', 'Коснитесь экрана, чтобы перейти с поверхности озера в зазеркалье и обратно.', 'Щёлкните мышью или нажмите пробел, чтобы перейти с поверхности озера в зазеркалье и обратно.', 'Каждый кактус и каждая куча соли есть только в одном из двух миров. Бегите в другом.', 'Соберите 10 звёзд, чтобы выдержать одно столкновение.', 'Рекорд', 'Новый рекорд!', 'По небу Уюни пройдено {n} м!', 'Ещё раз'],
vi: ['Dạo bước trên trời: Uyuni', 'Chạy trên mặt hồ gương và đổi giữa hai thế giới trong chớp mắt. Trò chơi một ngón tay.', 'Chạm để đổi trên và dưới', 'Chạm vào màn hình để đổi giữa mặt hồ và thế giới trong gương.', 'Nhấp chuột hoặc nhấn phím cách để đổi giữa mặt hồ và thế giới trong gương.', 'Mỗi cây xương rồng hay đống muối chỉ có ở một trong hai thế giới. Hãy chạy ở thế giới còn lại.', 'Gom đủ 10 ngôi sao để chịu được một lần va chạm.', 'Kỷ lục', 'Kỷ lục mới!', 'Mình đã đi {n} m trên bầu trời Uyuni!', 'Chơi lại'],
tr: ['Gökyüzünde Yürü: Uyuni', 'Ayna gibi bir gölde koş, iki dünya arasında bir anda geçiş yap. Tek parmakla oynanan bir oyun.', 'Üst ile altı değiştirmek için dokun', 'Göl yüzeyi ile aynadaki dünya arasında geçiş yapmak için ekrana dokun.', 'Göl yüzeyi ile aynadaki dünya arasında geçiş yapmak için tıkla veya boşluk tuşuna bas.', 'Her kaktüs ve tuz yığını iki dünyadan yalnızca birinde bulunur. Diğerinde koş.', '10 yıldız topla, bir çarpışmaya dayan.', 'En iyi', 'Yeni rekor!', 'Uyuni’de gökyüzünde {n} m yürüdüm!', 'Tekrar oyna'],
th: ['เดินบนท้องฟ้า: อูยูนี', 'วิ่งบนทะเลสาบกระจก สลับสองโลกได้ในพริบตา เกมที่เล่นด้วยนิ้วเดียว', 'แตะเพื่อสลับบนกับล่าง', 'แตะหน้าจอเพื่อสลับระหว่างผิวน้ำกับโลกในกระจก', 'คลิกหรือกดแป้นเว้นวรรคเพื่อสลับระหว่างผิวน้ำกับโลกในกระจก', 'กระบองเพชรและกองเกลือแต่ละอันมีอยู่ในโลกเดียวเท่านั้น ให้วิ่งในอีกโลกหนึ่ง', 'เก็บดาวครบ 10 ดวง จะชนได้หนึ่งครั้งโดยไม่เป็นไร', 'ดีที่สุด', 'สถิติใหม่!', 'ฉันเดินบนท้องฟ้าที่อูยูนีได้ {n} ม.!', 'เล่นอีกครั้ง'],
ar: ['المشي على السماء: أويوني', 'اركض فوق بحيرة كالمرآة وبدّل بين عالمين في لحظة. لعبة بإصبع واحد.', 'المس للتبديل بين الأعلى والأسفل', 'المس الشاشة للتبديل بين سطح البحيرة والعالم داخل المرآة.', 'انقر أو اضغط مفتاح المسافة للتبديل بين سطح البحيرة والعالم داخل المرآة.', 'كل صبّارة أو كومة ملح موجودة في عالم واحد فقط. اركض في العالم الآخر.', 'اجمع 10 نجوم لتنجو من اصطدام واحد.', 'الأفضل', 'رقم قياسي جديد!', 'مشيتُ {n} م على السماء في أويوني!', 'العب مجددًا'],
hi: ['आसमान पर चलो: उयूनी', 'आईने जैसी झील पर दौड़ें और पल भर में दो दुनियाओं के बीच बदलें। एक उँगली का गेम।', 'ऊपर और नीचे बदलने के लिए टैप करें', 'झील की सतह और आईने की दुनिया के बीच बदलने के लिए स्क्रीन पर टैप करें।', 'झील की सतह और आईने की दुनिया के बीच बदलने के लिए क्लिक करें या स्पेस दबाएँ।', 'हर कैक्टस या नमक का ढेर सिर्फ़ एक ही दुनिया में होता है। दूसरी दुनिया में दौड़ें।', '10 तारे इकट्ठा करें, तो एक बार टकराने पर भी बच जाएँगे।', 'सर्वश्रेष्ठ', 'नया रिकॉर्ड!', 'उयूनी के आसमान पर {n} मीटर की सैर!', 'फिर खेलें'],
bn: ['আকাশে হাঁটা: উয়ুনি', 'আয়নার মতো হ্রদে দৌড়ান, মুহূর্তেই দুই জগতের মধ্যে বদলান। এক আঙুলের খেলা।', 'ওপর-নিচ বদলাতে ট্যাপ করুন', 'হ্রদের উপরিভাগ আর আয়নার ভেতরের জগতের মধ্যে বদলাতে স্ক্রিনে ট্যাপ করুন।', 'হ্রদের উপরিভাগ আর আয়নার ভেতরের জগতের মধ্যে বদলাতে ক্লিক করুন বা স্পেস চাপুন।', 'প্রতিটি ক্যাকটাস বা লবণের ঢিবি শুধু একটি জগতেই থাকে। অন্য জগতে দৌড়ান।', '১০টি তারা জোগাড় করলে একবার ধাক্কা খেলেও টিকে যাবেন।', 'সেরা', 'নতুন রেকর্ড!', 'উয়ুনির আকাশে {n} মিটার হাঁটলাম!', 'আবার খেলুন'],
ur: ['آسمان پر چلنا: اویونی', 'آئینے جیسی جھیل پر دوڑیں اور پل بھر میں دو دنیاؤں کے درمیان بدلیں۔ ایک انگلی کا گیم۔', 'اوپر نیچے بدلنے کے لیے ٹیپ کریں', 'جھیل کی سطح اور آئینے کی دنیا کے درمیان بدلنے کے لیے اسکرین پر ٹیپ کریں۔', 'جھیل کی سطح اور آئینے کی دنیا کے درمیان بدلنے کے لیے کلک کریں یا اسپیس دبائیں۔', 'ہر کیکٹس یا نمک کا ڈھیر صرف ایک دنیا میں ہوتا ہے۔ دوسری دنیا میں دوڑیں۔', '10 ستارے جمع کریں تو ایک بار ٹکرانے پر بھی بچ جائیں گے۔', 'بہترین', 'نیا ریکارڈ!', 'اویونی کے آسمان پر {n} میٹر کی سیر!', 'دوبارہ کھیلیں'],
sw: ['Tembea Juu ya Anga: Uyuni', 'Kimbia juu ya ziwa la kioo na ubadilishe dunia mbili papo hapo. Mchezo wa kidole kimoja.', 'Gusa ili kubadilisha juu na chini', 'Gusa skrini ili kubadilisha kati ya uso wa ziwa na dunia ya ndani ya kioo.', 'Bofya au bonyeza Space ili kubadilisha kati ya uso wa ziwa na dunia ya ndani ya kioo.', 'Kila kaktasi au rundo la chumvi lipo katika dunia moja tu. Kimbia katika dunia nyingine.', 'Kusanya nyota 10 ili ustahimili mgongano mmoja.', 'Bora zaidi', 'Rekodi mpya!', 'Nimetembea mita {n} juu ya anga la Uyuni!', 'Cheza tena'],
ta: ['வானத்தில் நடை: உயுனி', 'கண்ணாடி ஏரியில் ஓடி, நொடியில் இரண்டு உலகங்களுக்கு இடையே மாறுங்கள். ஒரு விரல் விளையாட்டு.', 'மேல், கீழ் மாற தட்டுங்கள்', 'ஏரியின் மேற்பரப்புக்கும் கண்ணாடி உலகத்துக்கும் இடையே மாற திரையைத் தட்டுங்கள்.', 'ஏரியின் மேற்பரப்புக்கும் கண்ணாடி உலகத்துக்கும் இடையே மாற கிளிக் செய்யுங்கள் அல்லது Space விசையை அழுத்துங்கள்.', 'ஒவ்வொரு கள்ளிச்செடியும் உப்புக் குவியலும் ஒரே ஒரு உலகத்தில்தான் இருக்கும். மற்ற உலகத்தில் ஓடுங்கள்.', '10 நட்சத்திரங்களைச் சேர்த்தால் ஒரு முறை மோதினாலும் தப்பிக்கலாம்.', 'சிறந்தது', 'புதிய சாதனை!', 'உயுனியின் வானத்தில் {n} மீ நடந்தேன்!', 'மீண்டும் விளையாடு'],
};
export const SKY = {};
for (const l in RAW) { if (RAW[l].length !== KEYS.length) throw new Error(l); SKY[l] = Object.fromEntries(KEYS.map((k, i) => [k, RAW[l][i]])); }
// 2つの世界の説明と、始まりの一言
const HOW2 = {
 "ja": "地上にはサボテンと塩の山、鏡の空には月と雷雲があります。ない方の世界へ移って、よけます。",
 "en": "Cacti and salt piles stand on the ground. Moons and storm clouds fill the sky in the mirror. Dodge them by switching worlds.",
 "es": "En el suelo hay cactus y montones de sal. En el cielo del espejo hay lunas y nubes de tormenta. Esquívalos cambiando de mundo.",
 "pt": "No chão há cactos e montes de sal. No céu do espelho há luas e nuvens de tempestade. Desvie trocando de mundo.",
 "de": "Am Boden stehen Kakteen und Salzhaufen. Am Spiegelhimmel gibt es Monde und Gewitterwolken. Weiche aus, indem du die Welt wechselst.",
 "fr": "Au sol, il y a des cactus et des tas de sel. Dans le ciel du miroir, des lunes et des nuages d’orage. Évitez-les en changeant de monde.",
 "it": "A terra ci sono cactus e mucchi di sale. Nel cielo dello specchio ci sono lune e nubi temporalesche. Evitali cambiando mondo.",
 "ko": "땅에는 선인장과 소금 더미가, 거울 속 하늘에는 달과 먹구름이 있습니다. 반대쪽 세계로 옮겨 피하세요.",
 "id": "Di tanah ada kaktus dan gundukan garam. Di langit cermin ada bulan dan awan badai. Hindari dengan berpindah dunia.",
 "ru": "На земле стоят кактусы и кучи соли, а в зеркальном небе — луны и грозовые тучи. Уклоняйтесь, переходя в другой мир.",
 "vi": "Trên mặt đất có xương rồng và đống muối. Trên bầu trời trong gương có mặt trăng và mây giông. Hãy né bằng cách đổi thế giới.",
 "tr": "Yerde kaktüsler ve tuz yığınları, aynadaki gökyüzünde aylar ve fırtına bulutları var. Dünya değiştirerek onlardan kaç.",
 "th": "บนพื้นมีกระบองเพชรและกองเกลือ บนท้องฟ้าในกระจกมีดวงจันทร์และเมฆฝนฟ้าคะนอง สลับโลกเพื่อหลบ",
 "ar": "على الأرض صبّار وأكوام ملح، وفي سماء المرآة أقمار وغيوم رعدية. تفادَها بالانتقال إلى العالم الآخر.",
 "hi": "ज़मीन पर कैक्टस और नमक के ढेर हैं, आईने के आसमान में चाँद और तूफ़ानी बादल। दुनिया बदलकर इनसे बचें।",
 "bn": "মাটিতে আছে ক্যাকটাস আর লবণের ঢিবি, আয়নার আকাশে চাঁদ আর ঝড়ের মেঘ। জগৎ বদলে এগুলো এড়ান।",
 "ur": "زمین پر کیکٹس اور نمک کے ڈھیر ہیں، آئینے کے آسمان میں چاند اور طوفانی بادل۔ دنیا بدل کر ان سے بچیں۔",
 "sw": "Ardhini kuna kaktasi na marundo ya chumvi. Kwenye anga la kioo kuna miezi na mawingu ya dhoruba. Yakwepe kwa kubadilisha dunia.",
 "ta": "தரையில் கள்ளிச்செடிகளும் உப்புக் குவியல்களும், கண்ணாடி வானத்தில் நிலவுகளும் இடிமேகங்களும் உள்ளன. உலகம் மாறி அவற்றைத் தவிருங்கள்.",
 "zh-Hant": "地面上有仙人掌和鹽堆，鏡中的天空有月亮和雷雲。切換到另一個世界來躲開。"
};
const STORY = {
 "ja": "雨のあと、塩湖の水は\nもうひとつの空につながる",
 "en": "After the rain, the lake\nopens onto another sky",
 "es": "Después de la lluvia, el lago\nse abre a otro cielo",
 "pt": "Depois da chuva, o lago\nse abre para outro céu",
 "de": "Nach dem Regen öffnet sich der See\nzu einem anderen Himmel",
 "fr": "Après la pluie, le lac\ns’ouvre sur un autre ciel",
 "it": "Dopo la pioggia, il lago\nsi apre su un altro cielo",
 "ko": "비가 그치면 소금 호수는\n또 하나의 하늘과 이어진다",
 "id": "Setelah hujan, danau garam\nterhubung ke langit yang lain",
 "ru": "После дождя озеро\nоткрывает путь в другое небо",
 "vi": "Sau cơn mưa, mặt hồ\nmở ra một bầu trời khác",
 "tr": "Yağmurdan sonra göl\nbaşka bir gökyüzüne açılır",
 "th": "หลังฝนตก ทะเลสาบเกลือ\nเชื่อมไปสู่อีกท้องฟ้าหนึ่ง",
 "ar": "بعد المطر، تنفتح البحيرة\nعلى سماء أخرى",
 "hi": "बारिश के बाद झील\nएक दूसरे आसमान में खुलती है",
 "bn": "বৃষ্টির পরে হ্রদটি\nআরেক আকাশে খুলে যায়",
 "ur": "بارش کے بعد جھیل\nایک اور آسمان میں کھلتی ہے",
 "sw": "Baada ya mvua, ziwa\nhufungukia anga jingine",
 "ta": "மழைக்குப் பின் ஏரி\nஇன்னொரு வானத்துக்குத் திறக்கிறது",
 "zh-Hant": "雨後的鹽湖，\n通往另一片天空"
};
for (const l in SKY) { if (!HOW2[l] || !STORY[l]) throw new Error(l); SKY[l].how2 = HOW2[l]; SKY[l].story = STORY[l]; }
