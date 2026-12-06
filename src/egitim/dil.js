// Arayüz metinleri (TR/EN), ayarlar ve Twemoji. Teori bilgisi burada YOK; yalnız cümle kalıpları.
import { notaAdi, NOTA_RENKLERI, GAMLAR } from './teori.js';
// Theory bölümünün konu metinleri (içerik dosyaları hiçbir şey içe aktarmaz: döngü yok).
import { TEORI_METINLERI } from './teori/index.js';

/** @typedef {'tr' | 'en'} Dil */
/** @typedef {{ dil: Dil, sistem: 'harf' | 'solfej' }} Ayar */

/** @type {Record<Dil, Record<string, string>>} */
export const METINLER = {
  tr: {
    dilSec: 'Dil seç', sistemSoru: 'Uygulamada hangisini kullanmak istersiniz?',
    sistemHarf: 'Harf sistemi', sistemSolfej: 'Solfej',
    ilerleme: 'Soru {n} / {toplam}',
    'soru.nota-adi': 'Portredeki notanın adı ne?', 'soru.aralik': 'İki nota arası üçlü mü, beşli mi?',
    'soru.akor-tani': 'Bu akorun adı ne?', 'soru.major-minor': 'Bu akor majör mü, minör mü?',
    'soru.eksik-nota': 'Akorda eksik nota hangisi? {notalar}', 'soru.akor-kur': '{akor} akorunu piyanoda kur.',
    'soru.final': 'Final kapısı: akor yürüyüşünü sırayla kur: {akorlar}',
    'soru.nota-dizisi': 'Portredeki notaları soldan sağa sırayla piyanoda çal.',
    'soru.gam-cal': 'Gam: {gam}. Notalarını kökten başlayarak sırayla çal.',
    'soru.gam-akor': 'Gam: {gam}. {basamak}. notasından başlayıp birer harf atlarsan ({notalar}) hangi akor olur?',
    gamEtiketi: '{kok} majör gamı', siraniz: 'Çaldığın sıra: {dizi}', siraBos: 'Henüz nota çalmadın.',
    'tur.nota-dizisi': 'Nota dizisi', 'tur.gam-cal': 'Gam çal', 'tur.gam-akor': 'Gamdan akor',
    'ipucu.dizi': 'Soldaki ilk notadan başla; her notanın adını bulup aynı sırayla bas.',
    'ipucu.gam': 'Gam kök notadan başlar ve hiç harf atlamadan sırayla yedi nota çıkar.',
    'aciklama.gam': '{gam}: {notalar}.',
    'ipucu.gamAkor': 'Gamı yaz, {basamak}. notadan başlayıp bir atla, bir al: 1-3-5.',
    uclu: 'Üçlü', besli: 'Beşli', major: 'Majör', minor: 'Minör', akorEtiketi: '{kok} {karakter} ({ad})',
    anaTheory: 'Theory', anaGame: 'Game', anaSayfa: 'Ana sayfa',
    kendiniSina: 'Kendini sına', sinaBitti: 'Bitti! Sonuçlar yalnız bu ekranda; hiçbir yere gönderilmez.', tekrarCoz: 'Tekrar çöz',
    sinaDogru: 'Doğru ({cevap})', sinaYanlis: 'Cevabın: {cevap} · Doğrusu: {dogru}',
    ilkDersKart: 'Notalar ve piyano', ilkDersOzet: '7 nota, renkleri ve piyanodaki yerleri',
    dersBaslik: 'İlk ders: Notalar', dersAciklama: 'Her notanın rengi, adı, portredeki yeri ve sesi.',
    sonraki: 'Sonraki', gun: 'Gün {gun}',
    geri: 'Geri', kontrol: 'Kontrol et', temizle: 'Temizle', dinle: 'Dinle', dogru: 'Doğru!', yanlis: 'Yanlış.',
    dogruCevap: 'Doğru cevap: {cevap}',
    kartAdi: 'Kart {no}', kartOzeti: '{turler} ({sayi} soru)',
    puan: 'Puan: {dogru} / {toplam} (%{yuzde})',
    'tur.nota-adi': 'Nota adı', 'tur.aralik': 'Aralık', 'tur.akor-tani': 'Akor tanı', 'tur.major-minor': 'Majör / minör',
    'tur.eksik-nota': 'Eksik nota', 'tur.akor-kur': 'Akor kur', 'tur.final': 'Final kapısı',
    sonrakiAkor: 'Sonraki akor', sokak: 'Merkez sokak', kapiKilitli: '{bar} kilitli. Bugünün odası: {oda}',
    kapiAcik: '{bar}: şifreyi çöz, kilidi aç.', barAcildi: '{bar} açıldı!', yurume: '◀ ▶ ya da ok tuşları: yürü · Gir: kapıya gir',
    gir: 'Gir', maceraBasla: 'Maceraya başla', barAdi: 'Bar {no}', yakinda: 'Bu bar yakında açılacak.', kapiYanlis: 'Kilit tutmadı. Soru sona eklendi.', barlarAcik: 'Kapı açıldı! Barın içi bir sonraki aşamada.', modNota: 'Nota Kilidi', modAkor: 'Akor Kilidi', sokagaDon: 'Sokağa dön', kilit: 'Kilit {n} / {toplam}',
    konuDisi: 'Ben sadece müzik teorisi ve bulmacalar hakkında yardım edebilirim {emoji}',
    clefiGenel: 'Notalar, aralıklar, akorlar ya da bulmacalar hakkında sorabilirsin.',
    clefiAyar: 'Dil ve nota adlarını sağ üstteki Ayarlar düğmesinden değiştirebilirsin.',
    'ayar.clefi': 'Yardımcı asistan', 'clefi.cagir': 'Clefi\'yi çağır', 'clefi.acik': 'Clefi: Açık', 'clefi.kapatildi': 'Clefi dinlenmeye gitti. İstediğinde yine çağırabilirsin.',
    'clefi.onayBaslik': 'Clefi\'yi çağıralım mı?', 'clefi.onayMetin': 'Clefi, takıldığın sorularda ipucu veren yardımcın. Daha sade anlatmak için cihazında çalışan küçük bir yapay zekâ modeli kullanır: ilk seferde yaklaşık 400 MB indirilir, sonra tarayıcında saklanır. Hiçbir bilgin bir yere gönderilmez. Wi-Fi önerilir.',
    'clefi.onayKuralli': 'Clefi, takıldığın sorularda ders içeriğinden gelen ipuçlarıyla yardım eder ve müzik teorisi sorularını cevaplar. Hiçbir şey indirilmez, hiçbir bilgin gönderilmez.',
    'clefi.indir': 'İndir ve çağır', 'clefi.cagirKisa': 'Çağır', 'clefi.vazgec': 'Vazgeç', 'clefi.yukleniyor': 'Clefi yolda… %{yuzde}', 'clefi.yukleniyorMb': 'Clefi yolda… %{yuzde} · {mb} MB indi', 'clefi.beklemeden': 'Beklemeden çağır', 'clefi.yavas': 'Bağlantı yavaş görünüyor. Clefi\'yi beklemeden çağırabilirsin; model arka planda inmeye devam eder.', 'clefi.arkaPlan': 'Clefi\'nin yapay zekâsı arka planda iniyor… %{yuzde}', 'clefi.hazir': 'Clefi\'nin yapay zekâsı hazır.',
    'clefi.hata': 'Model indirilemedi. Clefi kurallı ipuçlarıyla yardım edecek.',
    'clefi.gelisBaslik': 'Artık Clefi\'n var!', 'clefi.gelisMetin': 'Ben senin yardımcı asistanınım. Takıldığında köşedeki bana dokun, sana ipucu vereyim.', 'clefi.tamam': 'Hadi başlayalım',
    'clefi.dugme': 'Clefi\'ye sor', 'clefi.selam': 'Takıldın mı? İpucu isteyebilir ya da bana soru sorabilirsin.', 'clefi.ipucuIste': 'İpucu ver', 'clefi.sorYer': 'Bir şey sor…', 'clefi.gonder': 'Sor',
    'clefi.soruYok': 'Şu an çözülecek bir soru yok. Notalar, aralıklar ya da akorlar hakkında bana soru sorabilirsin.',
    'clefi.hatirla': 'Şunu hatırla: {metin}', 'clefi.cozum': 'Çözüm: {metin}', 'clefi.dusunuyor': 'Düşünüyorum…',
    ayarlar: 'Ayarlar', kapat: 'Kapat', 'ayar.dil': 'Dil', 'ayar.sistem': 'Nota adları', 'ayar.ses': 'Ses', 'ayar.hareket': 'Animasyon', 'ayar.yazi': 'Yazı boyutu', acik: 'Açık', kapali: 'Kapalı', yaziNormal: 'Normal', yaziBuyuk: 'Büyük', dilAdi: 'Türkçe', hakkinda: 'Emoji görselleri: Twemoji (jdecked/twemoji), CC-BY 4.0 lisansıyla.',
    'yer.cizgi': 'Bu nota alttan {sayi}. çizgide.', 'yer.aralik': 'Bu nota alttan {sayi}. aralıkta.',
    'yer.ek-cizgi.alt': 'Bu nota portrenin altındaki ek çizgide.', 'yer.ek-cizgi.ust': 'Bu nota portrenin üstündeki ek çizgide.',
    'yer.dis-aralik.alt': 'Bu nota alt çizginin hemen altında.', 'yer.dis-aralik.ust': 'Bu nota üst çizginin hemen üstünde.',
    'ipucu.nota': 'Alt çizgi {alt}. Oradan yukarı doğru çizgi-aralık-çizgi diye say.',
    'adim.nota': 'Alt çizgiden başla: {dizi}. Bu nota {ad}.',
    'aciklama.nota': '{yer} Sol anahtarında bu yer {ad}.',
    'ipucu.aralik': 'Alttaki notadan üsttekine kadar harfleri say: kendisi dahil 3 harf üçlü, 5 harf beşli.',
    'aciklama.aralik': '{dizi}: {sayi} harf, yani {cevap}.',
    'ipucu.akor': 'Akor kök notadan başlar ve bir harf atlayarak üç nota dizilir. Kök nota: {kok}.',
    'aciklama.akor': '{akor} = {notalar}.',
    'ipucu.karakter': 'Kök ile ortadaki nota arasını say: {yarim} yarım ses. 4 ise majör, 3 ise minör.',
    'aciklama.karakter': '{akor}: kök ile orta nota arası {yarim} yarım ses, yani {cevap}.',
    'aciklama.final': 'I–IV–V yürüyüşü: {dizi}.',
    // ---- Theory bölümü arayüzü ve şekil yazıları ----
    'teoriUi.dinle': 'Dinle', 'teoriUi.ileri': 'İleri', 'teoriUi.tekrarDene': 'Tekrar dene', 'teoriUi.anlatim': 'Anlatım {n}/{toplam}',
    'teoriUi.soru': 'Soru {n}/{toplam}', 'teoriUi.tekrarSoru': 'Tekrar sorusu', 'teoriUi.konuBitti': 'Konu bitti!', 'teoriUi.kilitli': 'Kilitli',
    'teoriUi.konuListesi': 'Konu listesi', 'teoriUi.sonuc': 'İlk denemede doğru: {dogru} / {toplam}', 'teoriUi.puan': 'İlk deneme: {dogru}/{toplam}',
    'teoriUi.kilitNot': 'Önceki konuyu bitirince açılır.', 'teoriUi.biten': 'Biten konu: {n} / {toplam}', 'teoriUi.dogru': 'Doğru!', 'teoriUi.yanlis': 'Tam değil.', 'teoriUi.dinleyin': 'Önce dinle…',
    cevabiCal: 'Doğru cevabı çal',
    'teoriUi.notaBas': 'Piyanoda bas.', 'teoriUi.tekrarNot': 'Bu soru sona eklendi; konu, hepsini doğru yapınca biter.',
    'sekil.cizgiler': 'çizgiler', 'sekil.araliklar': 'aralıklar', 'sekil.vurus1': '1 vuruş', 'sekil.vurusN': '{n} vuruş',
    'sekil.deger.birlik': 'birlik', 'sekil.deger.ikilik': 'ikilik', 'sekil.deger.dortluk': 'dörtlük', 'sekil.deger.sekizlik': 'sekizlik', 'sekil.deger.onaltilik': 'onaltılık',
    'sekil.susku': '{ad} susku', 'sekil.noktali': 'noktalı {ad}', 'sekil.guclu': 'güçlü vuruş', 'sekil.bagToplam': '1 + 1 = 2 vuruş, tek ses',
    'sekil.bagAd': 'bağ: aynı nota', 'sekil.legatoAd': 'legato: farklı notalar',
    'sekil.solAnahtari': 'Sol anahtarı', 'sekil.faAnahtari': 'Fa anahtarı', 'sekil.anahtarCizgi': '{sira}. çizgi = {ad}',
    'sekil.siyahYok': 'Mi–Fa ve Si–Do arasında siyah tuş yok: yarım ton', 'sekil.T': 'T', 'sekil.Y': 'Y',
    'sekil.diyez': 'diyez ♯: yarım ton yukarı', 'sekil.bemol': 'bemol ♭: yarım ton aşağı', 'sekil.naturel': 'natürel ♮: işareti kaldırır',
    'sekil.cresc': 'crescendo: gittikçe güçlenerek', 'sekil.decresc': 'decrescendo: gittikçe hafifleyerek',
    'sekil.nuans.pp': 'çok hafif', 'sekil.nuans.p': 'hafif', 'sekil.nuans.mp': 'orta hafif', 'sekil.nuans.mf': 'orta güçlü', 'sekil.nuans.f': 'güçlü', 'sekil.nuans.ff': 'çok güçlü',
    'sekil.akor.maj': '{kok} majör', 'sekil.akor.m': '{kok} minör', 'sekil.akor.dim': '{kok} eksik (azaltılmış)', 'sekil.akor.aug': '{kok} artık',
    'sekil.akor.7': '{kok} 7 (dominant 7\'li)', 'sekil.akor.maj7': '{kok} majör 7', 'sekil.akor.m7': '{kok} minör 7', 'sekil.akor.m7b5': '{kok} yarım eksik',
    'sekil.majorTon': '{kok} majör', 'sekil.minorTon': '{kok} minör', 'sekil.isaretsiz': 'donanım yok',
    'sekil.aralikAd.1': '1\'li (aynı ses)', 'sekil.aralikAd.2': '2\'li', 'sekil.aralikAd.3': '3\'lü', 'sekil.aralikAd.4': '4\'lü', 'sekil.aralikAd.5': '5\'li',
    'sekil.aralikAd.6': '6\'lı', 'sekil.aralikAd.7': '7\'li', 'sekil.aralikAd.8': '8\'li (oktav)',
  },
  en: {
    dilSec: 'Choose language', sistemSoru: 'Which one would you like to use?',
    sistemHarf: 'Letter names', sistemSolfej: 'Solfège',
    ilerleme: 'Question {n} / {toplam}',
    'soru.nota-adi': 'What is the name of the note on the staff?', 'soru.aralik': 'Is the interval a third or a fifth?',
    'soru.akor-tani': 'What is the name of this chord?', 'soru.major-minor': 'Is this chord major or minor?',
    'soru.eksik-nota': 'Which note is missing from the chord? {notalar}', 'soru.akor-kur': 'Build the {akor} chord on the piano.',
    'soru.final': 'Final door: build the chord progression in order: {akorlar}',
    'soru.nota-dizisi': 'Play the notes on the staff from left to right on the piano.',
    'soru.gam-cal': 'Play the notes of the {gam} in order, starting from the root.',
    'soru.gam-akor': 'Start on note {basamak} of the {gam} and skip one letter each time ({notalar}). Which chord is it?',
    gamEtiketi: '{kok} major scale', siraniz: 'Your order: {dizi}', siraBos: 'You have not played a note yet.',
    'tur.nota-dizisi': 'Note sequence', 'tur.gam-cal': 'Play the scale', 'tur.gam-akor': 'Chord from scale',
    'ipucu.dizi': 'Start with the leftmost note; name each note and press them in the same order.',
    'ipucu.gam': 'A scale starts on its root and climbs seven notes without skipping a letter.',
    'aciklama.gam': '{gam}: {notalar}.',
    'ipucu.gamAkor': 'Write out the scale, start on note {basamak}, then take every other note: 1-3-5.',
    uclu: 'Third', besli: 'Fifth', major: 'Major', minor: 'Minor', akorEtiketi: '{kok} {karakter} ({ad})',
    anaTheory: 'Theory', anaGame: 'Game', anaSayfa: 'Home',
    kendiniSina: 'Test yourself', sinaBitti: 'Done! Your results stay on this screen and are never sent anywhere.', tekrarCoz: 'Try again',
    sinaDogru: 'Correct ({cevap})', sinaYanlis: 'You said: {cevap} · Answer: {dogru}',
    ilkDersKart: 'Notes and the piano', ilkDersOzet: 'The 7 notes, their colours and where they are on the piano',
    dersBaslik: 'First lesson: Notes', dersAciklama: 'Each note\'s colour, name, place on the staff and sound.',
    sonraki: 'Next', gun: 'Day {gun}',
    geri: 'Back', kontrol: 'Check', temizle: 'Clear', dinle: 'Listen', dogru: 'Correct!', yanlis: 'Not quite.',
    dogruCevap: 'Correct answer: {cevap}',
    kartAdi: 'Card {no}', kartOzeti: '{turler} ({sayi} questions)',
    puan: 'Score: {dogru} / {toplam} ({yuzde}%)',
    'tur.nota-adi': 'Note name', 'tur.aralik': 'Interval', 'tur.akor-tani': 'Name the chord', 'tur.major-minor': 'Major / minor',
    'tur.eksik-nota': 'Missing note', 'tur.akor-kur': 'Build the chord', 'tur.final': 'Final door',
    sonrakiAkor: 'Next chord', sokak: 'Main street', kapiKilitli: '{bar} is locked. Today\'s room: {oda}',
    kapiAcik: '{bar}: solve the code to open the lock.', barAcildi: '{bar} is open!', yurume: '◀ ▶ or arrow keys: walk · Enter: go in',
    gir: 'Enter', maceraBasla: 'Start the adventure', barAdi: 'Bar {no}', yakinda: 'This bar opens soon.', kapiYanlis: 'The lock did not budge. The question goes to the end.', barlarAcik: 'The door is open! The bar interior comes in the next stage.', modNota: 'Note Lock', modAkor: 'Chord Lock', sokagaDon: 'Back to the street', kilit: 'Lock {n} / {toplam}',
    konuDisi: 'I can only help with music theory and the puzzles {emoji}',
    clefiGenel: 'You can ask about notes, intervals, chords or the puzzles.',
    clefiAyar: 'You can change the language and note names with the Settings button at the top right.',
    'ayar.clefi': 'Helper assistant', 'clefi.cagir': 'Call Clefi', 'clefi.acik': 'Clefi: On', 'clefi.kapatildi': 'Clefi went to rest. You can call it again any time.',
    'clefi.onayBaslik': 'Shall we call Clefi?', 'clefi.onayMetin': 'Clefi is your helper that gives hints when you are stuck. To explain more simply, it uses a small AI model that runs on your device: about 400 MB is downloaded the first time, then kept in your browser. None of your data is sent anywhere. Wi-Fi recommended.',
    'clefi.onayKuralli': 'This device cannot run the AI model. Clefi still helps with rule-based hints; nothing is downloaded.',
    'clefi.indir': 'Download and call', 'clefi.cagirKisa': 'Call', 'clefi.vazgec': 'Cancel', 'clefi.yukleniyor': 'Clefi is on the way… {yuzde}%', 'clefi.yukleniyorMb': 'Clefi is on the way… {yuzde}% · {mb} MB downloaded', 'clefi.beklemeden': 'Call without waiting', 'clefi.yavas': 'The connection looks slow. You can call Clefi without waiting; the model keeps downloading in the background.', 'clefi.arkaPlan': 'Clefi\'s AI is downloading in the background… {yuzde}%', 'clefi.hazir': 'Clefi\'s AI is ready.',
    'clefi.hata': 'The model could not be downloaded. Clefi will help with rule-based hints.',
    'clefi.gelisBaslik': 'Now you have Clefi!', 'clefi.gelisMetin': 'I am your helper assistant. When you get stuck, tap me in the corner and I will give you a hint.', 'clefi.tamam': 'Let\'s go',
    'clefi.dugme': 'Ask Clefi', 'clefi.selam': 'Stuck? Ask for a hint or ask me a question.', 'clefi.ipucuIste': 'Give a hint', 'clefi.sorYer': 'Ask something…', 'clefi.gonder': 'Ask',
    'clefi.soruYok': 'There is no question to solve right now. You can ask me about notes, intervals or chords.',
    'clefi.hatirla': 'Remember this: {metin}', 'clefi.cozum': 'Solution: {metin}', 'clefi.dusunuyor': 'Thinking…',
    ayarlar: 'Settings', kapat: 'Close', 'ayar.dil': 'Language', 'ayar.sistem': 'Note names', 'ayar.ses': 'Sound', 'ayar.hareket': 'Animation', 'ayar.yazi': 'Text size', acik: 'On', kapali: 'Off', yaziNormal: 'Normal', yaziBuyuk: 'Large', dilAdi: 'English', hakkinda: 'Emoji graphics: Twemoji (jdecked/twemoji), licensed CC-BY 4.0.',
    'yer.cizgi': 'This note is on line {sayi} from the bottom.', 'yer.aralik': 'This note is in space {sayi} from the bottom.',
    'yer.ek-cizgi.alt': 'This note is on the ledger line below the staff.', 'yer.ek-cizgi.ust': 'This note is on the ledger line above the staff.',
    'yer.dis-aralik.alt': 'This note sits just below the bottom line.', 'yer.dis-aralik.ust': 'This note sits just above the top line.',
    'ipucu.nota': 'The bottom line is {alt}. Count upwards line-space-line from there.',
    'adim.nota': 'Start at the bottom line: {dizi}. This note is {ad}.',
    'aciklama.nota': '{yer} In the treble clef that place is {ad}.',
    'ipucu.aralik': 'Count the letters from the lower note to the upper one, both included: 3 letters is a third, 5 is a fifth.',
    'aciklama.aralik': '{dizi}: {sayi} letters, so it is a {cevap}.',
    'ipucu.akor': 'A chord starts on its root and stacks three notes, skipping one letter each time. Root: {kok}.',
    'aciklama.akor': '{akor} = {notalar}.',
    'ipucu.karakter': 'Count from the root to the middle note: {yarim} semitones. 4 means major, 3 means minor.',
    'aciklama.karakter': '{akor}: {yarim} semitones from root to middle note, so it is {cevap}.',
    'aciklama.final': 'The I–IV–V progression: {dizi}.',
    'teoriUi.dinle': 'Listen', 'teoriUi.ileri': 'Next', 'teoriUi.tekrarDene': 'Try again', 'teoriUi.anlatim': 'Lesson {n}/{toplam}',
    'teoriUi.soru': 'Question {n}/{toplam}', 'teoriUi.tekrarSoru': 'Review question', 'teoriUi.konuBitti': 'Topic complete!', 'teoriUi.kilitli': 'Locked',
    'teoriUi.konuListesi': 'Topic list', 'teoriUi.sonuc': 'Right on the first try: {dogru} / {toplam}', 'teoriUi.puan': 'First try: {dogru}/{toplam}',
    'teoriUi.kilitNot': 'Opens when you finish the previous topic.', 'teoriUi.biten': 'Topics done: {n} / {toplam}', 'teoriUi.dogru': 'Correct!', 'teoriUi.yanlis': 'Not quite.', 'teoriUi.dinleyin': 'Listen first…',
    cevabiCal: 'Play the answer',
    'teoriUi.notaBas': 'Press it on the piano.', 'teoriUi.tekrarNot': 'This question moved to the end; the topic ends when all are right.',
    'sekil.cizgiler': 'lines', 'sekil.araliklar': 'spaces', 'sekil.vurus1': '1 beat', 'sekil.vurusN': '{n} beats',
    'sekil.deger.birlik': 'whole', 'sekil.deger.ikilik': 'half', 'sekil.deger.dortluk': 'quarter', 'sekil.deger.sekizlik': 'eighth', 'sekil.deger.onaltilik': 'sixteenth',
    'sekil.susku': '{ad} rest', 'sekil.noktali': 'dotted {ad}', 'sekil.guclu': 'strong beat', 'sekil.bagToplam': '1 + 1 = 2 beats, one sound',
    'sekil.bagAd': 'tie: same note', 'sekil.legatoAd': 'slur: different notes',
    'sekil.solAnahtari': 'Treble (G) clef', 'sekil.faAnahtari': 'Bass (F) clef', 'sekil.anahtarCizgi': 'line {sira} = {ad}',
    'sekil.siyahYok': 'No black key between E–F and B–C: a half step', 'sekil.T': 'W', 'sekil.Y': 'H',
    'sekil.diyez': 'sharp ♯: a half step up', 'sekil.bemol': 'flat ♭: a half step down', 'sekil.naturel': 'natural ♮: cancels the sign',
    'sekil.cresc': 'crescendo: getting louder', 'sekil.decresc': 'decrescendo: getting softer',
    'sekil.nuans.pp': 'very soft', 'sekil.nuans.p': 'soft', 'sekil.nuans.mp': 'medium soft', 'sekil.nuans.mf': 'medium loud', 'sekil.nuans.f': 'loud', 'sekil.nuans.ff': 'very loud',
    'sekil.akor.maj': '{kok} major', 'sekil.akor.m': '{kok} minor', 'sekil.akor.dim': '{kok} diminished', 'sekil.akor.aug': '{kok} augmented',
    'sekil.akor.7': '{kok} 7 (dominant seventh)', 'sekil.akor.maj7': '{kok} major 7', 'sekil.akor.m7': '{kok} minor 7', 'sekil.akor.m7b5': '{kok} half-diminished',
    'sekil.majorTon': '{kok} major', 'sekil.minorTon': '{kok} minor', 'sekil.isaretsiz': 'no sharps or flats',
    'sekil.aralikAd.1': 'unison', 'sekil.aralikAd.2': '2nd', 'sekil.aralikAd.3': '3rd', 'sekil.aralikAd.4': '4th', 'sekil.aralikAd.5': '5th',
    'sekil.aralikAd.6': '6th', 'sekil.aralikAd.7': '7th', 'sekil.aralikAd.8': 'octave',
  },
};

// Theory konu metinleri ortak sözlüğe katılır; arayüz anahtarıyla çakışan olursa arayüzünki kalır.
for (const dil of ['tr', 'en']) METINLER[dil] = { ...TEORI_METINLERI[dil], ...METINLER[dil] };

/** Anahtarın metnini {değişken}leri doldurarak döner; bilinmeyen dil Türkçeye, eksik anahtar anahtarın kendisine düşer. */
// Object.hasOwn: "constructor" gibi kalıtılmış adlar dil ya da anahtar sayılmasın (bozuk kayıt koruması).
export function cevir(dil, anahtar, degiskenler = {}) {
  const sozluk = Object.hasOwn(METINLER, dil) ? METINLER[dil] : METINLER.tr;
  const kalip = Object.hasOwn(sozluk, anahtar) ? sozluk[anahtar] : anahtar;
  return kalip.replace(/\{(\w+)\}/g, (_, ad) => String(degiskenler[ad] ?? `{${ad}}`));
}

/** İngilizcede hep harf; Türkçede kullanıcının seçtiği sistem (harf ya da solfej). */
export function notaEtiketi(harf, ayar) {
  if (!ayar) throw new TypeError('notaEtiketi: ayar gerekli ({ dil, sistem })');
  return notaAdi(harf, ayar.dil === 'en' ? 'harf' : ayar.sistem);
}

/** "Fa majör (F)" / "F major (F)"; kök ad seçilen sisteme göre yazılır. */
export function akorEtiketi(ad, karakter, kok, ayar) {
  return cevir(ayar.dil, 'akorEtiketi', {
    kok: notaEtiketi(kok, ayar), karakter: cevir(ayar.dil, karakter).toLocaleLowerCase(ayar.dil), ad,
  });
}

const AYAR_ANAHTARI = 'theoryedu-ayar';
export const VARSAYILAN_AYAR = /** @type {Ayar} */ ({ dil: 'tr', sistem: 'solfej' });

/** Kayıtlı ayarı okur; bozuk ya da tanımsız değerler varsayılana döner. */
export function ayarOku(depo) {
  try {
    const okunan = JSON.parse(depo.getItem(AYAR_ANAHTARI) ?? 'null');
    // Nesne olmayan kayıt ('5', '"tr"', '[]', 'true') geçersiz sayılır: dil ekranı yeniden açılır.
    if (!okunan || typeof okunan !== 'object' || Array.isArray(okunan)) return null;
    const dil = Object.hasOwn(METINLER, okunan.dil) ? okunan.dil : VARSAYILAN_AYAR.dil;
    // İngilizcede nota adı hep harf (dilSecimi ile aynı kural); sistem alanı eksik kayıt da harf olur.
    if (dil === 'en') return { dil, sistem: 'harf' };
    return { dil, sistem: ['harf', 'solfej'].includes(okunan.sistem) ? okunan.sistem : VARSAYILAN_AYAR.sistem };
  } catch {
    return null;
  }
}
/** Ayarı yazar; depo kapalı/dolu ise (gizli sekme) uygulama durmaz, seçim yalnız o oturumda geçerli kalır. */
export function ayarYaz(depo, ayar) {
  try {
    depo.setItem(AYAR_ANAHTARI, JSON.stringify(ayar));
  } catch { /* kalıcılık başarısız; bellekteki ayar kullanılır */ }
}

/**
 * Dil düğmesinin sonucu. İngilizcede nota adı hep harf olduğu için sistem sorulmaz;
 * Türkçede karşılaştırma ekranı açılır (görev 14). Bilinmeyen dil Türkçe sayılır.
 */
export const dilSecimi = (dil) => (dil === 'en'
  ? { ayar: { dil: 'en', sistem: 'harf' }, sistemSorulsun: false }
  : { ayar: { dil: 'tr', sistem: VARSAYILAN_AYAR.sistem }, sistemSorulsun: true });

/** İlk açılışta (kayıtlı ayar yok) dil ekranı; dil bir kez seçildiyse doğrudan ana sayfa. */
export const acilisBolumu = (kayitliAyar) => (kayitliAyar ? 'hazir' : 'dil');

/** Karşılaştırma ekranı: üstte harf (C–E–G), altta solfej (Do–Mi–Sol); aynı sütun aynı renk. */
export const karsilastirmaSatirlari = () => ['harf', 'solfej'].map((sistem) => ({
  sistem,
  notalar: GAMLAR.C.map((harf) => ({ etiket: notaAdi(harf, sistem), renk: NOTA_RENKLERI[harf] })),
}));

/**
 * Twemoji SVG adresi. Windows bayrakları "TR" harfi gösterdiği için emojiler görselle verilir.
 * U+FE0F (görünüm seçici) Twemoji dosya adlarında yer almaz.
 */
const YEREL_EMOJI = new Set(['1f1f9-1f1f7', '1f1ec-1f1e7', '1f512']);
export function twemojiAdresi(emoji) {
  const kod = Array.from(emoji).map((c) => c.codePointAt(0).toString(16)).filter((k) => k !== 'fe0f').join('-');
  // Uygulamanın kullandığı emojiler (bayraklar, kilit) pakette gelir; okul ağı dış CDN'i engellese de görünür.
  if (YEREL_EMOJI.has(kod)) return `../assets/egitim/emoji/${kod}.svg`;
  return `https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/svg/${kod}.svg`;
}

/** Twemoji <img> HTML'i; alt metni emojinin kendisidir (görsel yüklenmezse o görünür). */
export const emojiHtml = (emoji) => `<img class="emoji" src="${twemojiAdresi(emoji)}" alt="${emoji}" draggable="false">`;
