import bowImg from '../assets/images/bow.png';
import envelopeClosedImg from '../assets/images/envelope-closed.png';
import envelopeOpenImg from '../assets/images/envelope-open.png';
import cardCoverImg from '../assets/images/card-cover.png';
import waveImg from '../assets/images/wave.png';
import kissImg from '../assets/images/kiss.png';
import hugImg from '../assets/images/hug.png';
import behindImg from '../assets/images/behind.png';
import treeImg from '../assets/images/tree.png';
import type { ArtAsset, ArtKey, Lang, LetterData, UiCopy } from '../types/christmas';

export const SCENE_IMAGES = {
  bow: bowImg,
  envelopeClosed: envelopeClosedImg,
  envelopeOpen: envelopeOpenImg,
  cardCover: cardCoverImg,
} as const;

export const ART_ASSETS: Record<ArtKey, ArtAsset> = {
  wave: {
    src: waveImg,
    w: 480,
    h: 472,
    alt: {
      ru: 'Тёплая иллюстрация пары, машущей на прощание у рождественских огней',
      vi: 'Tranh minh họa cặp đôi vẫy tay ấm áp dưới ánh đèn Giáng sinh',
    },
  },
  kiss: {
    src: kissImg,
    w: 480,
    h: 482,
    alt: {
      ru: 'Нежная иллюстрация влюблённой пары, целующейся в зимних шапочках',
      vi: 'Tranh minh họa cặp đôi đang hôn nhau dịu dàng trong trang phục mùa đông',
    },
  },
  hug: {
    src: hugImg,
    w: 480,
    h: 472,
    alt: {
      ru: 'Иллюстрация пары в крепких рождественских объятиях',
      vi: 'Tranh minh họa cặp đôi ôm nhau thật chặt trong không khí Giáng sinh',
    },
  },
  behind: {
    src: behindImg,
    w: 480,
    h: 488,
    alt: {
      ru: 'Иллюстрация объятий со спины в зимний вечер',
      vi: 'Tranh minh họa cái ôm ấm áp từ phía sau trong buổi tối mùa đông',
    },
  },
  tree: {
    src: treeImg,
    w: 420,
    h: 575,
    alt: {
      ru: 'Наряженная рождественская ёлка с подарками',
      vi: 'Cây thông Giáng sinh được trang trí rực rỡ cùng những hộp quà',
    },
  },
};

export const SAMPLE_LETTERS: Record<Lang, LetterData> = {
  ru: {
    title: 'С Рождеством, любимый!',
    to: 'Моему любимому мужу,',
    body: `Вот и снова Рождество — время, когда вокруг столько огоньков, звучит любимая музыка и особенно хочется верить в маленькие чудеса. В этой праздничной атмосфере мне захотелось написать тебе несколько строк и сказать то, что я не всегда умею выразить словами.

Любимый мой,

Я так рада, что однажды мы встретились среди миллионов людей, нашли друг друга, полюбили и решили идти по жизни вместе. Для меня ты не просто любимый мужчина, ты мой самый близкий человек, мой муж, с которым я хочу делить всё: радостные моменты, непростые дни и наши общие мечты о будущем.

[img:kiss]

Спасибо тебе за то, что ты стараешься, за всё, что делаешь, даже если не всегда говоришь об этом вслух. Спасибо за твою любовь, заботу и терпение. Я знаю, что жизнь не всегда бывает лёгкой. Бывают дни, когда мы оба устаём, когда что-то идёт не по плану и не всё получается так, как нам хочется. Но мне очень хочется, чтобы, несмотря ни на что, мы всегда оставались друг для друга самыми близкими людьми, умели слышать и понимать друг друга, поддерживали друг друга и вместе справлялись со всеми трудностями.

[img:behind]

В это Рождество я хочу пожелать тебе самого главного: крепкого здоровья, душевного спокойствия и успехов во всём, за что ты берёшься. Пусть все твои старания обязательно принесут свои плоды, а мечты постепенно становятся реальностью. Я очень хочу, чтобы у тебя всё получалось и чтобы у тебя было как можно больше поводов улыбаться.

Ещё я очень мечтаю, чтобы впереди у нас было много-много счастливых Рождеств вместе. Чтобы мы вместе наряжали ёлку, готовили что-нибудь вкусное, проводили уютные вечера и радовались даже самым обычным мелочам. И пусть спустя много лет, оглядываясь назад, мы будем улыбаться и понимать, что всё это время не зря выбирали друг друга, берегли нашу любовь и всегда держались за руки.

[img:hug]

С Рождеством, мой любимый! ❤️

Пусть этот праздник принесёт тебе много тепла, радости и спокойствия. Пусть в твоей жизни будет больше хороших моментов, рядом всегда будут любимые люди, а всё самое светлое и доброе обязательно сбывается.

[img:wave]

Я люблю тебя сегодня, завтра и ещё очень-очень много Рождеств подряд.

Крепко обнимаю и целую.

[img:tree]`,
    from: 'Всегда твоя,\nтвоя жена ♡',
  },
  vi: {
    title: 'Merry Christmas, My Love ♡',
    to: 'Gửi chồng yêu của em,',
    body: `Giáng Sinh lại đến rồi, mùa của những ánh đèn lung linh, những bản nhạc dịu dàng và những điều ước nhỏ bé. Trong không khí ấm áp của mùa lễ hội, em muốn dành một chút thời gian để viết cho anh vài dòng, nói những điều đôi khi em chưa thể diễn đạt hết bằng lời.

Anh à,

Em cảm thấy thật may mắn vì giữa thế giới rộng lớn này, chúng mình đã gặp được nhau, yêu thương nhau và chọn đồng hành cùng nhau trên hành trình cuộc đời. Với em, anh không chỉ là người em yêu, mà còn là người bạn đời, người để em sẻ chia những niềm vui, những nỗi buồn và cả những ước mơ về tương lai.

[img:kiss]

Cảm ơn anh vì đã luôn cố gắng, vì những điều anh âm thầm làm, vì tình yêu, sự quan tâm và kiên nhẫn anh dành cho em. Em biết cuộc sống đôi khi không dễ dàng, có những ngày cả hai đều mệt mỏi, có những chuyện không phải lúc nào cũng như mong đợi. Nhưng em mong rằng dù cuộc sống có đưa chúng mình đi qua bao nhiêu thử thách, chúng ta vẫn sẽ luôn nắm tay nhau, kiên nhẫn lắng nghe và cùng nhau vượt qua mọi điều.

[img:behind]

Giáng Sinh năm nay, em mong anh luôn khỏe mạnh, bình an, công việc thuận lợi, những nỗ lực của anh đều được đền đáp xứng đáng và mọi ước mơ trong lòng anh sẽ từng bước trở thành hiện thực.

Em cũng mong chúng mình sẽ có thật nhiều mùa Giáng Sinh bên nhau. Cùng trang trí cây thông, cùng chuẩn bị những bữa ăn ấm cúng, cùng đi qua những ngày bình thường nhưng hạnh phúc. Mong rằng sau này, khi nhìn lại những năm tháng đã qua, chúng ta có thể mỉm cười vì đã luôn chọn yêu thương và không buông tay nhau.

[img:hug]

Merry Christmas, chồng yêu của em! ❤️

Chúc người em yêu một mùa Giáng Sinh thật ấm áp, bình yên và ngập tràn niềm vui. Mong mọi điều dịu dàng nhất trên thế giới này sẽ đến với anh.

[img:wave]

Em yêu anh, hôm nay, ngày mai và cả những mùa Giáng Sinh rất xa về sau.

[img:tree]`,
    from: 'Mãi yêu anh,\nVợ của anh ♡',
  },
};

export const UI_COPY: Record<Lang, UiCopy> = {
  ru: {
    compose: 'Написать письмо',
    hint: 'Нажми на конверт, чтобы открыть письмо',
    opening: 'Открываю…',
    sealing: 'Запечатываю…',
    read: 'Читать письмо',
    view: 'Открытка',
    close: 'Закрыть письмо',
    sheetT: 'Твоё письмо',
    fTitle: 'Заголовок',
    fTo: 'Кому',
    fBody: 'Текст письма',
    fFrom: 'Подпись',
    reset: 'Образец письма',
    cancel: 'Отмена',
    save: 'Сохранить',
    openAria: 'Открыть конверт',
    letterAria: 'Рождественское письмо',
    cardAria: 'Рождественская открытка — нажмите, чтобы прочитать письмо',
    letterBodyAria: 'Текст рождественского письма',
    langGroupAria: 'Язык / Ngôn ngữ',
    artHint: 'Рисунки: [img:kiss], [img:behind], [img:hug], [img:wave], [img:tree]',
    musicShort: 'Музыка',
    musicPlayAria: 'Включить рождественскую музыку',
    musicPauseAria: 'Выключить рождественскую музыку',
    musicPlayingStatus: 'Музыка включена.',
    musicPausedStatus: 'Музыка выключена.',
    exportImage: 'PNG',
    exportPdf: 'PDF',
    exportingImage: 'Создаю PNG…',
    exportImageHint: 'Скачать всё письмо как изображение PNG',
    exportPdfHint: 'Открыть окно печати и сохранить письмо в PDF',
    skipToContent: 'Перейти к письму',
    requiredFieldAria: 'Обязательное поле',
    scrollableHint: 'Используйте клавиши со стрелками или Page Down для прокрутки текста письма',
    imageExportedStatus: 'Изображение письма сохранено.',
    imageExportFailedStatus: 'Не удалось создать изображение. Попробуйте ещё раз.',
    pdfExportStatus: 'Открылось окно печати. Выберите «Сохранить как PDF».',
    envelopeOpenedStatus: 'Конверт открыт. Нажмите «Читать письмо», чтобы перевернуть открытку.',
    envelopeClosedStatus: 'Письмо закрыто.',
    flippedToTextStatus: 'Открыт текст письма.',
    flippedToCoverStatus: 'Открыта обложка открытки.',
    letterSavedStatus: 'Ваше письмо сохранено.',
    letterSavedSessionOnlyStatus:
      'Письмо обновлено только для этой сессии — браузер запретил сохранение. Скачайте PNG или PDF, чтобы не потерять текст.',
    sessionOnlyNotice:
      'Сохранено только на время этой сессии (хранилище браузера недоступно). Скачайте PNG или PDF, чтобы сохранить копию.',
    dismissNoticeAria: 'Скрыть уведомление',
    langChangedStatus: 'Язык переключён на русский.',
    resetAppliedStatus: 'Загружен образец письма.',
    shareBtn: 'Поделиться',
    shareBtnAria: 'Создать личную ссылку и поделиться открыткой',
    shareModalTitle: 'Личное письмо и QR',
    shareModalCloseAria: 'Закрыть окно отправки',
    shareLinkLabel: 'Личная ссылка для получателя',
    copyLink: 'Копировать',
    copiedLink: 'Скопировано',
    copyFailedStatus: 'Не удалось скопировать ссылку. Скопируйте её вручную.',
    qrTitle: 'QR-код открытки',
    qrCaption: 'Наведите камеру, чтобы открыть это письмо в режиме только для чтения.',
    downloadQr: 'Скачать QR',
    qrSaveHint: 'На iPhone и iPad выберите «Сохранить изображение» в системном меню отправки. На компьютере QR-код скачивается в PNG.',
    qrDownloadedStatus: 'QR-код открытки сохранён.',
    qrSharedStatus: 'QR-код открыт через системное меню отправки.',
    qrDownloadFailedStatus: 'Не удалось подготовить QR-код для сохранения. Попробуйте ещё раз.',
    socialTitle: 'Поделиться в соцсетях',
    nativeShare: 'Отправить…',
    applyDraft: 'Обновить открытку',
    readOnlyLabel: 'Личное письмо · только чтение',
    previewReadOnly: 'Режим получателя',
    exitPreview: 'Выйти из просмотра',
    shareCustomHint: 'Персональная ссылка зашита в URL — получатель увидит ваше письмо только для чтения.',
    shareSampleHint: 'Короткая ссылка откроет эту открытку сразу в режиме только для чтения.',
    shareBodyRequired: 'Заполните поля «Кому» и «Текст письма».',
  },
  vi: {
    compose: 'Viết thư của bạn',
    hint: 'Chạm vào phong bì để mở thư',
    opening: 'Đang mở…',
    sealing: 'Đang đóng dấu sáp…',
    read: 'Đọc thư',
    view: 'Xem thiệp',
    close: 'Đóng thư',
    sheetT: 'Viết thư của bạn',
    fTitle: 'Tiêu đề',
    fTo: 'Gửi tới',
    fBody: 'Lời nhắn',
    fFrom: 'Người gửi',
    reset: 'Dùng thư mẫu',
    cancel: 'Hủy',
    save: 'Lưu thư',
    openAria: 'Mở phong bì',
    letterAria: 'Thư Giáng sinh',
    cardAria: 'Thiệp Giáng sinh — nhấn để đọc lời nhắn bên trong',
    letterBodyAria: 'Nội dung thư Giáng sinh',
    langGroupAria: 'Ngôn ngữ / Язык',
    artHint: 'Chèn tranh vẽ: [img:kiss], [img:behind], [img:hug], [img:wave], [img:tree]',
    musicShort: 'Nhạc',
    musicPlayAria: 'Phát nhạc hộp âm Giáng sinh',
    musicPauseAria: 'Tạm dừng nhạc Giáng sinh',
    musicPlayingStatus: 'Đã bật nhạc Giáng sinh.',
    musicPausedStatus: 'Đã tạm dừng nhạc Giáng sinh.',
    exportImage: 'Ảnh PNG',
    exportPdf: 'Lưu PDF',
    exportingImage: 'Đang tạo PNG…',
    exportImageHint: 'Tải toàn bộ bức thư thành tệp ảnh PNG',
    exportPdfHint: 'Mở hộp thoại in để lưu hoặc in bức thư dưới dạng PDF',
    skipToContent: 'Chuyển tới nội dung chính',
    requiredFieldAria: 'Trường bắt buộc',
    scrollableHint: 'Dùng phím mũi tên lên xuống hoặc Page Down để cuộn đọc hết thư',
    imageExportedStatus: 'Đã tải ảnh bức thư.',
    imageExportFailedStatus: 'Không thể tạo ảnh. Vui lòng thử lại.',
    pdfExportStatus: 'Đã mở hộp thoại in. Hãy chọn “Save as PDF” để lưu thư.',
    envelopeOpenedStatus: 'Đã mở phong bì. Nhấn “Đọc thư” để xem lời nhắn.',
    envelopeClosedStatus: 'Đã đóng thư.',
    flippedToTextStatus: 'Đã lật sang mặt nội dung thư.',
    flippedToCoverStatus: 'Đã lật sang mặt bìa thiệp.',
    letterSavedStatus: 'Đã lưu bức thư của bạn.',
    letterSavedSessionOnlyStatus:
      'Thư chỉ được lưu cho phiên hiện tại vì trình duyệt chặn bộ nhớ. Hãy xuất PNG hoặc PDF để giữ lại.',
    sessionOnlyNotice:
      'Chỉ lưu trong phiên này (bộ nhớ trình duyệt bị chặn). Hãy tải PNG hoặc PDF để giữ bản sao.',
    dismissNoticeAria: 'Đóng thông báo',
    langChangedStatus: 'Đã chuyển sang tiếng Việt.',
    resetAppliedStatus: 'Đã khôi phục nội dung thư mẫu.',
    shareBtn: 'Chia sẻ',
    shareBtnAria: 'Tạo đường dẫn thư riêng và chia sẻ thiệp',
    shareModalTitle: 'Tạo thư riêng & Chia sẻ',
    shareModalCloseAria: 'Đóng hộp thoại chia sẻ',
    shareLinkLabel: 'Đường dẫn thư riêng (người nhận chỉ đọc)',
    copyLink: 'Sao chép',
    copiedLink: 'Đã sao chép',
    copyFailedStatus: 'Không thể tự sao chép, bạn hãy chọn và sao chép đường dẫn.',
    qrTitle: 'Mã QR mở thiệp',
    qrCaption: 'Quét mã để mở phong bì và đọc bức thư ở chế độ chỉ đọc.',
    downloadQr: 'Tải mã QR',
    qrSaveHint: 'Trên iPhone/iPad, chọn “Lưu hình ảnh” trong bảng Chia sẻ. Trên máy tính, mã QR được tải xuống dạng PNG.',
    qrDownloadedStatus: 'Đã tải xuống ảnh mã QR.',
    qrSharedStatus: 'Đã chia sẻ mã QR qua bảng chia sẻ hệ thống.',
    qrDownloadFailedStatus: 'Không thể chuẩn bị mã QR để lưu. Vui lòng thử lại.',
    socialTitle: 'Chia sẻ qua mạng xã hội',
    nativeShare: 'Chia sẻ nhanh…',
    applyDraft: 'Lưu lên thiệp',
    readOnlyLabel: 'Thư riêng · Chỉ đọc',
    previewReadOnly: 'Xem thử chế độ người nhận',
    exitPreview: 'Thoát xem thử',
    shareCustomHint: 'Nội dung thư riêng được đóng gói gọn trong liên kết; người nhận chỉ xem và không thể chỉnh sửa.',
    shareSampleHint: 'Đường dẫn ngắn gọn mở trực tiếp tấm thiệp này ở chế độ người nhận chỉ đọc.',
    shareBodyRequired: 'Vui lòng nhập tên người nhận và nội dung lời nhắn.',
  },
};
