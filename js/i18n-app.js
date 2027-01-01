// 一時停止と、アプリだけで使う文言
const KEYS = ['paused', 'resume', 'offer', 'watch', 'skip', 'extended', 'adSettings', 'privacy', 'photo'];
const RAW = {
  ja: ['一時停止', 'つづける', '日が沈んでしまった。もう少しだけ、明るくする？', '広告を見て、＋15秒', '結果を見る', '日没を15秒のばした', '広告の設定', 'プライバシーポリシー', 'トリック写真を撮る'],
  en: ['Paused', 'Resume', 'The sun has set. Need a little more daylight?', 'Watch an ad: +15 s', 'See result', 'Sunset delayed by 15 s', 'Ad settings', 'Privacy policy', 'Take a trick photo'],
  es: ['En pausa', 'Continuar', 'El sol se ha puesto. ¿Un poco más de luz?', 'Ver anuncio: +15 s', 'Ver resultado', 'Ocaso retrasado 15 s', 'Ajustes de anuncios', 'Política de privacidad', 'Hacer una foto truco'],
  pt: ['Em pausa', 'Continuar', 'O sol se pôs. Quer um pouco mais de luz?', 'Ver anúncio: +15 s', 'Ver resultado', 'Pôr do sol adiado em 15 s', 'Configurar anúncios', 'Política de privacidade', 'Tirar foto com ilusão'],
  de: ['Pause', 'Weiter', 'Die Sonne ist weg. Noch etwas Tageslicht?', 'Werbung ansehen: +15 s', 'Zum Ergebnis', 'Sonnenuntergang 15 s verzögert', 'Werbeeinstellungen', 'Datenschutz', 'Trickfoto machen'],
  fr: ['En pause', 'Reprendre', 'Le soleil est couché. Encore un peu de lumière ?', 'Voir une pub : +15 s', 'Voir le résultat', 'Coucher retardé de 15 s', 'Réglages des pubs', 'Confidentialité', 'Prendre une photo trompe-l’œil'],
  it: ['In pausa', 'Continua', 'Il sole è tramontato. Ancora un po’ di luce?', 'Guarda annuncio: +15 s', 'Vedi risultato', 'Tramonto ritardato di 15 s', 'Impostazioni annunci', 'Privacy', 'Scatta una foto illusione'],
  ko: ['일시정지', '계속하기', '해가 졌어요. 조금 더 밝게 할까요?', '광고 보고 +15초', '결과 보기', '일몰을 15초 늦춤', '광고 설정', '개인정보처리방침', '착시 사진 찍기'],
  'zh-Hant': ['暫停', '繼續', '太陽下山了。要再亮一會兒嗎？', '看廣告，+15秒', '看結果', '日落延後了15秒', '廣告設定', '隱私權政策', '拍錯覺照片'],
  id: ['Dijeda', 'Lanjut', 'Matahari terbenam. Tambah sedikit cahaya?', 'Tonton iklan: +15 dtk', 'Lihat hasil', 'Senja ditunda 15 dtk', 'Setelan iklan', 'Kebijakan privasi', 'Ambil foto ilusi'],
  ru: ['Пауза', 'Продолжить', 'Солнце село. Добавить немного света?', 'Реклама: +15 с', 'К результату', 'Закат отложен на 15 с', 'Настройки рекламы', 'Конфиденциальность', 'Снять фото-иллюзию'],
  vi: ['Tạm dừng', 'Tiếp tục', 'Mặt trời đã lặn. Thêm chút ánh sáng nhé?', 'Xem quảng cáo: +15 giây', 'Xem kết quả', 'Hoãn hoàng hôn 15 giây', 'Cài đặt quảng cáo', 'Chính sách bảo mật', 'Chụp ảnh ảo giác'],
  tr: ['Duraklatıldı', 'Devam et', 'Güneş battı. Biraz daha ışık ister misin?', 'Reklam izle: +15 sn', 'Sonucu gör', 'Gün batımı 15 sn ertelendi', 'Reklam ayarları', 'Gizlilik politikası', 'Yanılsama fotoğrafı çek'],
  th: ['หยุดชั่วคราว', 'เล่นต่อ', 'ตะวันตกแล้ว ขอแสงอีกนิดไหม?', 'ดูโฆษณา +15 วินาที', 'ดูผล', 'เลื่อนตะวันตก 15 วินาที', 'ตั้งค่าโฆษณา', 'นโยบายความเป็นส่วนตัว', 'ถ่ายภาพลวงตา'],
  ar: ['متوقف مؤقتًا', 'متابعة', 'غربت الشمس. هل تريد ضوءًا أطول قليلًا؟', 'شاهد إعلانًا: +15 ث', 'عرض النتيجة', 'تأخر الغروب 15 ث', 'إعدادات الإعلانات', 'سياسة الخصوصية', 'التقط صورة خداع بصري'],
  hi: ['रुका हुआ', 'जारी रखें', 'सूरज डूब गया। थोड़ी और रोशनी चाहिए?', 'विज्ञापन देखें: +15 सेकंड', 'नतीजा देखें', 'सूर्यास्त 15 सेकंड टला', 'विज्ञापन सेटिंग', 'गोपनीयता नीति', 'भ्रम वाली फ़ोटो लें'],
  bn: ['বিরতি', 'চালিয়ে যান', 'সূর্য ডুবে গেছে। আর একটু আলো চাই?', 'বিজ্ঞাপন দেখুন: +১৫ সে.', 'ফল দেখুন', 'সূর্যাস্ত ১৫ সে. পিছিয়েছে', 'বিজ্ঞাপন সেটিংস', 'গোপনীয়তা নীতি', 'মজার বিভ্রম ছবি তুলুন'],
  ur: ['وقفہ', 'جاری رکھیں', 'سورج ڈوب گیا۔ تھوڑی اور روشنی چاہیے؟', 'اشتہار دیکھیں: +15 سیکنڈ', 'نتیجہ دیکھیں', 'غروب 15 سیکنڈ مؤخر', 'اشتہار کی ترتیبات', 'رازداری کی پالیسی', 'فریبِ نظر تصویر لیں'],
  sw: ['Imesitishwa', 'Endelea', 'Jua limetua. Unataka mwanga zaidi kidogo?', 'Tazama tangazo: +15 s', 'Ona matokeo', 'Machweo yamecheleweshwa s 15', 'Mipangilio ya matangazo', 'Sera ya faragha', 'Piga picha ya kiini macho'],
  ta: ['இடைநிறுத்தம்', 'தொடர்க', 'சூரியன் மறைந்தது. இன்னும் சற்று வெளிச்சம் வேண்டுமா?', 'விளம்பரம் பார்க்க: +15 வி', 'முடிவைக் காண்க', 'மறைவு 15 வி தாமதம்', 'விளம்பர அமைப்பு', 'தனியுரிமைக் கொள்கை', 'மாயப் படம் எடுக்க'],
};
export const APP = {};
for (const l in RAW) { if (RAW[l].length !== KEYS.length) throw new Error(l); APP[l] = Object.fromEntries(KEYS.map((k, i) => [k, RAW[l][i]])); }
