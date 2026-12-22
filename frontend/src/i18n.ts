export type Language = "ru" | "uz";

const dictionary: Record<string, string> = {
  "Обзор": "Umumiy ko‘rinish",
  "Список команд": "Jamoalar ro‘yxati",
  "Катастрофа": "Falokat",
  "Подготовка": "Tayyorgarlik",
  "Презентация команды": "Jamoa taqdimoti",
  "Подготовка к вопросам": "Savollarga tayyorgarlik",
  "Дебаты": "Debatlar",
  "Подсчёт результатов": "Natijalarni hisoblash",
  "В каждой игре все три аудитории получают разные сценарии. Повторение между первой и второй играми допускается, если это предусмотрено организаторами.": "Har bir o‘yinda uchala xona turli ssenariylarni oladi. Tashkilotchilar belgilagan hollarda birinchi va ikkinchi o‘yinlarda ssenariy takrorlanishi mumkin.",
  "Команды": "Jamoalar",
  "Аудитории": "Xonalar",
  "Катастрофы": "Falokatlar",
  "Распределение": "Taqsimlash",
  "Таймер": "Taymer",
  "Голосование": "Ovoz berish",
  "Финал": "Final",
  "История": "Tarix",
  "Настройки": "Sozlamalar",
  "УПРАВЛЕНИЕ": "BOSHQARUV",
  "Главный администратор": "Bosh administrator",
  "Полный доступ": "To‘liq kirish",
  "Система активна": "Tizim faol",
  "ПАНЕЛЬ УПРАВЛЕНИЯ": "BOSHQARUV PANELI",
  "Состояние аудиторий": "Xonalar holati",
  "Последние действия": "So‘nggi harakatlar",
  "Журнал активности системы": "Tizim faoliyati jurnali",
  "Проверьте состав команд.": "Jamoalar tarkibini tekshiring.",
  "Добавить команду": "Jamoa qo‘shish",
  "Название команды": "Jamoa nomi",
  "Поиск команды...": "Jamoani qidirish...",
  "Все аудитории": "Barcha xonalar",
  "Команды не найдены": "Jamoalar topilmadi",
  "Введите название": "Nomini kiriting",
  "Игровая аудитория": "O‘yin xonasi",
  "Состав команды": "Jamoa tarkibi",
  "Удалить участника": "Ishtirokchini o‘chirish",
  "PIN-КОД ДЛЯ ГОЛОСОВАНИЯ": "OVOZ BERISH UCHUN PIN-KOD",
  "Карточки с кодами команд": "Jamoa kodlari tushirilgan kartalar",
  "Распечатайте и выдайте каждой команде её индивидуальный PIN-код.": "Har bir jamoaga uning shaxsiy PIN-kodini chop etib bering.",
  "Распечатать карточки": "Kartalarni chop etish",
  "КАРТОЧКА КОМАНДЫ": "JAMOA KARTASI",
  "Сохраните код. Он понадобится представителю команды при голосовании.": "Kodni saqlab qo‘ying. U jamoa vakiliga ovoz berishda kerak bo‘ladi.",
  "Ведущий аудитории": "Xona boshlovchisi",
  "ФИО ведущего": "Boshlovchining F.I.Sh.",
  "Добавить сценарий": "Ssenariy qo‘shish",
  "Название катастрофы": "Falokat nomi",
  "Описание сценария": "Ssenariy tavsifi",
  "Назначение сценариев": "Ssenariylarni tayinlash",
  "Аудитория": "Xona",
  "Игра 1": "1-o‘yin",
  "Игра 2": "2-o‘yin",
  "Не назначено": "Tayinlanmagan",
  "Все три аудитории получили разные сценарии.": "Uchala xona turli ssenariylarni oldi.",
  "Разблокировать": "Qulfni ochish",
  "Первый этап": "Birinchi bosqich",
  "Второй этап": "Ikkinchi bosqich",
  "Распределение пока нельзя подтвердить.": "Taqsimotni hozircha tasdiqlab bo‘lmaydi.",
  "Команда": "Jamoa",
  "Участники": "Ishtirokchilar",
  "Новая аудитория": "Yangi xona",
  "Все проверки пройдены. Можно подтвердить распределение.": "Barcha tekshiruvlardan o‘tildi. Taqsimotni tasdiqlash mumkin.",
  "Выберите аудиторию": "Xonani tanlang",
  "Текущая игра": "Joriy o‘yin",
  "Команда на выступлении": "So‘zga chiqayotgan jamoa",
  "Не выбрана": "Tanlanmagan",
  "Старт": "Boshlash",
  "Пауза": "Pauza",
  "Сбросить": "Qayta tiklash",
  "Следующий этап →": "Keyingi bosqich →",
  "Таймеры всех аудиторий": "Barcha xonalar taymerlari",
  "Этапы игры": "O‘yin bosqichlari",
  "Формирование финала": "Finalni shakllantirish",
  "Группа A": "A guruhi",
  "Группа B": "B guruhi",
  "Суперфинал": "Superfinal",
  "Предварительные участники суперфинала": "Superfinalning dastlabki ishtirokchilari",
  "Журнал активности": "Faollik jurnali",
  "История пока пуста.": "Tarix hozircha bo‘sh.",
  "Информация о системе": "Tizim haqida ma’lumot",
  "Название проекта": "Loyiha nomi",
  "Версия интерфейса": "Interfeys versiyasi",
  "Хранение данных": "Ma’lumotlarni saqlash",
  "LocalStorage браузера": "Brauzer LocalStorage’i",
  "Серверная синхронизация": "Server sinxronizatsiyasi",
  "Ещё не подключена": "Hali ulanmagan",
  "Управление данными": "Ma’lumotlarni boshqarish",
  "Катастрофа не назначена": "Falokat tayinlanmagan",
  "Информация о сценарии появится после назначения катастрофы администратором.": "Ssenariy haqidagi ma’lumot administrator falokatni tayinlaganidan so‘ng paydo bo‘ladi.",
  "Ожидается выступление": "Chiqish kutilmoqda",
  "ИДЁТ ИГРА": "O‘YIN DAVOM ETMOQDA",
  "ВРЕМЯ ИСТЕКЛО": "VAQT TUGADI",
  "ОЖИДАНИЕ": "KUTILMOQDA",
  "Участник": "Ishtirokchi",
  "Аудитория не найдена": "Xona topilmadi",
  "Проверьте номер аудитории в адресе экрана.": "Ekran manzilidagi xona raqamini tekshiring.",
  "Вернуться в панель": "Panelga qaytish",
  "УЧАСТНИЧЕСКИЙ ЭКРАН": "ISHTIROKCHI EKRANI",
  "ИГРОВАЯ ЗОНА": "O‘YIN HUDUDI",
  "ТЕКУЩИЙ ЭТАП": "JORIY BOSQICH",
  "СЦЕНАРИЙ": "SSENARIY",
  "СЕЙЧАС ВЫСТУПАЕТ": "HOZIR SO‘ZGA CHIQMOQDA",
  "Следуйте указаниям ведущего аудитории": "Xona boshlovchisining ko‘rsatmalariga amal qiling",
  "Перемешать случайно": "Tasodifiy aralashtirish",
  "Подтвердить распределение": "Taqsimotni tasdiqlash",
  "Отменить изменения": "O‘zgarishlarni bekor qilish",
  "Черновик": "Qoralama",
  "Подтверждено": "Tasdiqlangan",
  "Поиск": "Qidirish",
  "Удалить": "O‘chirish",
  "Сохранить": "Saqlash",
  "Отмена": "Bekor qilish",
  "Да": "Ha",
  "Нет": "Yo‘q",
  "Добавить": "Qo‘shish",
  "Описание": "Tavsif",
  "Название": "Nomi",
  "Количество": "Miqdori",
  "Статус": "Holati",
  "Активна": "Faol",
  "Неактивна": "Faol emas",
  "Общее состояние TSUL Law Arena": "TSUL Law Arena umumiy holati",
  "Текущие таймеры и ответственные ведущие": "Joriy taymerlar va mas’ul boshlovchilar",
  "Управление аудиториями": "Xonalarni boshqarish",
  "Идёт игра": "O‘yin davom etmoqda",
  "Ожидание": "Kutilmoqda",
  "Ведущий:": "Boshlovchi:",
  "Не назначен": "Tayinlanmagan",
  "Открыть таймер": "Taymerni ochish",
  "Вся история →": "Barcha tarix →",
  "Все команды заполнены: в каждой указаны три участника.": "Barcha jamoalar to‘ldirilgan: har birida uch nafardan ishtirokchi ko‘rsatilgan.",
  "Создайте новую команду и назначьте ей аудиторию.": "Yangi jamoa yarating va unga xona tayinlang.",
  "+ Добавить команду": "+ Jamoa qo‘shish",
  "Случайное распределение": "Tasodifiy taqsimlash",
  "Измените поисковый запрос или выберите другую аудиторию.": "Qidiruv so‘rovini o‘zgartiring yoki boshqa xonani tanlang.",
  "Без названия": "Nomsiz",
  "Состав заполнен": "Tarkib to‘ldirilgan",
  "Состав не завершён": "Tarkib to‘liq emas",
  "заполнено": "to‘ldirilgan",
  "+ Участник": "+ Ishtirokchi",
  "Скопировать": "Nusxalash",
  "Сохранить изменения": "O‘zgarishlarni saqlash",
  "В библиотеке меньше шести сценариев. Добавьте недостающие сценарии, чтобы подготовить оба игровых раунда.": "Kutubxonada oltitadan kam ssenariy bor. Ikkala o‘yin bosqichini tayyorlash uchun yetishmayotgan ssenariylarni qo‘shing.",
  "Не подтверждено": "Tasdiqlanmagan",
  "Подтвердить игру": "O‘yinni tasdiqlash",
  "15 команд · 3 аудитории · по 5 команд в каждой": "15 ta jamoa · 3 ta xona · har birida 5 tadan jamoa",
  "Перемешать случайным образом": "Tasodifiy aralashtirish",
  "Подтвердить первое распределение": "Birinchi taqsimotni tasdiqlash",
  "Изменить распределение": "Taqsimotni o‘zgartirish",
  "Создать случайное распределение": "Tasodifiy taqsimot yaratish",
  "Подтвердить второе распределение": "Ikkinchi taqsimotni tasdiqlash",
  "Сбросить черновик": "Qoralamani tiklash",
  "Открыть экран участников ↗": "Ishtirokchilar ekranini ochish ↗",
  "Таймер запущен": "Taymer ishga tushdi",
  "Время истекло": "Vaqt tugadi",
  "Таймер остановлен": "Taymer to‘xtatildi",
  "При достижении 00:00 таймер автоматически останавливается и подаёт звуковой сигнал. Переход к следующему этапу выполняется только после подтверждения ведущего.": "00:00 ga yetganda taymer avtomatik to‘xtaydi va ovozli signal beradi. Keyingi bosqichga faqat boshlovchi tasdiqlaganidan so‘ng o‘tiladi.",
  "Идёт отсчёт": "Vaqt hisoblanmoqda",
  "Остановлен": "To‘xtatilgan",
  "Таймеры аудиторий работают независимо друг от друга. Состояние сохраняется в браузере после обновления страницы.": "Xonalar taymerlari bir-biridan mustaqil ishlaydi. Holat sahifa yangilangandan keyin ham brauzerda saqlanadi.",
  "Голосование открыто": "Ovoz berish ochiq",
  "Голосование закрыто": "Ovoz berish yopiq",
  "Ключ администратора API": "API administrator kaliti",
  "Ключ хранится только в текущей сессии браузера. Не отправляйте его участникам и не добавляйте в репозиторий.": "Kalit faqat brauzerning joriy sessiyasida saqlanadi. Uni ishtirokchilarga yubormang va repozitoriyga qo‘shmang.",
  "Перед открытием список команд и PIN-коды синхронизируются с сервером. Каждая команда может проголосовать один раз за другую команду своей аудитории.": "Ovoz berishdan oldin jamoalar ro‘yxati va PIN-kodlar server bilan sinxronlanadi. Har bir jamoa o‘z xonasidagi boshqa jamoa uchun bir marta ovoz berishi mumkin.",
  "Открыть голосование": "Ovoz berishni ochish",
  "Закрыть голосование": "Ovoz berishni yopish",
  "Показать результаты": "Natijalarni ko‘rsatish",
  "Ссылка для участников скопирована.": "Ishtirokchilar havolasi nusxalandi.",
  "ССЫЛКА ДЛЯ УЧАСТНИКОВ": "ISHTIROKCHILAR UCHUN HAVOLA",
  "Скопировать ссылку": "Havolani nusxalash",
  "Открыть страницу": "Sahifani ochish",
  "Отсканируйте QR-код или отправьте ссылку представителям команд этой аудитории.": "QR-kodni skanerlang yoki havolani ushbu xonadagi jamoalar vakillariga yuboring.",
  "QR-код голосования": "Ovoz berish QR-kodi",
  "Голосование команды": "Jamoaviy ovoz berish",
  "PIN-код команды": "Jamoa PIN-kodi",
  "Проверка...": "Tekshirilmoqda...",
  "Продолжить": "Davom etish",
  "Вы вошли как": "Siz sifatida kirdingiz",
  "Выберите команду": "Jamoani tanlang",
  "Отправить голос": "Ovozni yuborish",
  "Голосование пока закрыто.": "Ovoz berish hozircha yopiq.",
  "Голос принят.": "Ovoz qabul qilindi.",
  "Один голос от каждой команды. За свою команду голосовать нельзя.": "Har bir jamoa faqat bir marta ovoz beradi. O‘z jamoangizga ovoz berish mumkin emas.",
  "Результаты голосования": "Ovoz berish natijalari",
  "Голосов принято:": "Qabul qilingan ovozlar:",
  "Голосование открыто на сервере.": "Ovoz berish serverda ochildi.",
  "Голосование закрыто на сервере.": "Ovoz berish serverda yopildi.",
  "Выполняется запрос...": "So‘rov bajarilmoqda...",
  "Введите ключ администратора.": "Administrator kalitini kiriting.",
  "Нет доступа администратора.": "Administrator ruxsati yo‘q.",
  "Неверный PIN-код.": "PIN-kod noto‘g‘ri.",
  "Нельзя голосовать за свою команду.": "O‘z jamoangizga ovoz bera olmaysiz.",
  "От этой команды голос уже принят.": "Bu jamoadan ovoz allaqachon qabul qilingan.",
  "Этот PIN-код не относится к выбранной аудитории.": "Bu PIN-kod tanlangan xonaga tegishli emas.",
  "Голосование сейчас закрыто.": "Ovoz berish hozir yopiq.",
  "Сначала закройте голосование.": "Avval ovoz berishni yoping.",
  "Аудитория не найдена.": "Xona topilmadi.",
  "Выбранная команда не найдена в этой аудитории.": "Tanlangan jamoa bu xonada topilmadi.",
  "Голосование пока закрыто. Дождитесь команды ведущего.": "Ovoz berish hozircha yopiq. Boshlovchining ko‘rsatmasini kuting.",
  "Приём голосов активен": "Ovozlar qabul qilinmoqda",
  "Ожидание запуска": "Ishga tushirish kutilmoqda",
  "В этой версии панель управляет состоянием голосования. Приём реальных голосов и QR-коды подключим через сервер.": "Ushbu versiyada panel ovoz berish holatini boshqaradi. Haqiqiy ovozlarni qabul qilish va QR-kodlar server orqali ulanadi.",
  "Реальные результаты появятся после подключения серверного модуля голосования.": "Haqiqiy natijalar ovoz berish server moduli ulangandan so‘ng paydo bo‘ladi.",
  "Восемь команд, две группы по четыре команды": "Sakkizta jamoa, to‘rtta jamoadan iborat ikkita guruh",
  "Состав подтверждён": "Tarkib tasdiqlandi",
  "Предварительный состав": "Dastlabki tarkib",
  "Выбор команд-финалистов": "Finalga chiqqan jamoalarni tanlash",
  "Отметьте команды, которые прошли в финал по итогам предыдущих этапов. Выберите ровно 8 команд.": "Oldingi bosqichlar natijalariga ko‘ra finalga chiqqan jamoalarni belgilang. Aynan 8 ta jamoani tanlang.",
  "Выбрано: 0 / 8": "Tanlandi: 0 / 8",
  "В финале": "Finalda",
  "Очистить выбор": "Tanlovni tozalash",
  "Изменить состав": "Tarkibni o‘zgartirish",
  "После выбора восьми команд они автоматически распределятся: первые четыре — группа A, следующие четыре — группа B.": "Sakkizta jamoa tanlangach, ular avtomatik taqsimlanadi: dastlabki to‘rttasi — A guruhi, keyingi to‘rttasi — B guruhi.",
  "Подтвердить состав": "Tarkibni tasdiqlash",
  "По регламенту в суперфинал проходят две лучшие команды из каждой группы. Пока выбор финалистов выполняется вручную после подтверждения результатов.": "Nizomga ko‘ra, har bir guruhdan eng yaxshi ikki jamoa superfinalga chiqadi. Hozircha natijalar tasdiqlangach, finalchilar qo‘lda tanlanadi.",
  "Подготовить предварительный список": "Dastlabki ro‘yxatni tayyorlash",
  "Автоматическое определение двух лучших команд пока не реализовано: судейские оценки остаются бумажными.": "Eng yaxshi ikki jamoani avtomatik aniqlash hali joriy etilmagan: hakamlar baholari qog‘oz shaklida qolmoqda.",
  "Очистить историю": "Tarixni tozalash",
  "Сброс удалит сохранённые команды, назначения сценариев, таймеры и историю в этом браузере.": "Qayta tiklash ushbu brauzerdagi saqlangan jamoalar, ssenariy tayinlovlari, taymerlar va tarixni o‘chiradi.",
  "Сбросить данные панели": "Panel ma’lumotlarini tiklash",
  "Сейчас выступает": "Hozir so‘zga chiqmoqda",
  "Новое распределение команд после первого этапа": "Birinchi bosqichdan keyin jamoalarni qayta taqsimlash",
  "КОМАНДА №": "JAMOA №",
  "АУДИТОРИЯ": "XONA",
  "Аудитория:": "Xona:",
  "Участники:": "Ishtirokchilar:",
  "Игра": "O‘yin",
  "ИГРА": "O‘YIN",
  "СЦЕНАРИЙ /": "SSENARIY /",
  "Показано:": "Ko‘rsatilmoqda:",
  "из": "dan",
  "Введите название команды.": "Jamoa nomini kiriting.",
  "Команда с таким названием уже существует.": "Bunday nomdagi jamoa allaqachon mavjud.",
  "По регламенту в команде должно быть ровно 3 участника.": "Nizomga ko‘ra, jamoada aynan 3 nafar ishtirokchi bo‘lishi kerak.",
  "Нельзя удалить последнее место. Оставьте хотя бы одно поле участника.": "Oxirgi ishtirokchi maydonini o‘chirib bo‘lmaydi. Kamida bitta maydon qoldiring.",
  "Для распределения необходимо ровно 15 команд и 3 аудитории.": "Taqsimlash uchun aynan 15 ta jamoa va 3 ta xona kerak.",
  "Сначала завершите и подтвердите первое распределение.": "Avval birinchi taqsimotni yakunlang va tasdiqlang.",
  "Для второго распределения необходимо ровно 15 команд и 3 аудитории.": "Ikkinchi taqsimlash uchun aynan 15 ta jamoa va 3 ta xona kerak.",
  "Список команд изменился после создания черновика. Создайте новое распределение.": "Qoralama yaratilgandan so‘ng jamoalar ro‘yxati o‘zgardi. Yangi taqsimot yarating.",
  "Подтвердить второе распределение? После подтверждения редактирование будет заблокировано.": "Ikkinchi taqsimot tasdiqlansinmi? Tasdiqlangandan so‘ng tahrirlash bloklanadi.",
  "Подтвердить первое распределение? После подтверждения редактирование будет заблокировано.": "Birinchi taqsimot tasdiqlansinmi? Tasdiqlangandan so‘ng tahrirlash bloklanadi.",
  "Введите название сценария.": "Ssenariy nomini kiriting.",
  "Этот сценарий уже назначен другой аудитории в этой игре.": "Bu ssenariy ushbu o‘yinda boshqa xonaga allaqachon tayinlangan.",
  "Для финала необходимо выбрать 8 команд.": "Final uchun 8 ta jamoani tanlash kerak.",
  "Сначала подтвердите состав финала.": "Avval final tarkibini tasdiqlang.",
  "Код скопирован.": "Kod nusxalandi.",
  "Случайно распределить 15 команд по трём аудиториям? Текущее распределение будет заменено.": "15 ta jamoani uchta xonaga tasodifiy taqsimlaysizmi? Joriy taqsimot almashtiriladi.",
  "Разблокировать первое распределение для изменений?": "Birinchi taqsimotni o‘zgartirish uchun qulfdan chiqarasizmi?",
  "Создать новое случайное распределение для второго этапа?": "Ikkinchi bosqich uchun yangi tasodifiy taqsimot yaratasizmi?",
  "Разблокировать второе распределение для изменений?": "Ikkinchi taqsimotni o‘zgartirish uchun qulfdan chiqarasizmi?",
  "Удалить черновик второго распределения?": "Ikkinchi taqsimot qoralamasi o‘chirilsinmi?",
  "Перейти к следующему этапу? Текущий таймер будет остановлен.": "Keyingi bosqichga o‘tasizmi? Joriy taymer to‘xtatiladi.",
  "Очистить историю действий?": "Harakatlar tarixi tozalansinmi?",
  "Версия платформы": "Platforma versiyasi",
  "Серверный диск + локальный кэш": "Server diski + mahalliy kesh",
  "Подключена": "Ulangan",
  "Подключение...": "Ulanmoqda...",
  "Сохранение...": "Saqlanmoqda...",
  "Ошибка — проверьте ключ и сервер": "Xatolik — kalit va serverni tekshiring",
  "Ожидает ключ администратора": "Administrator kaliti kutilmoqda",
};
const patterns: Array<[RegExp, (match: string, ...groups: string[]) => string]> = [
  [/^Команда (\d+)$/, (_match, n) => "Jamoa " + n],
  [/^Аудитория (\d+)$/, (_match, n) => "Xona " + n],
  [/^Участник (\d+)$/, (_match, n) => "Ishtirokchi " + n],
  [/^(\d+) из 5 команд\.$/, (_match, n) => "5 ta jamoadan " + n + " tasi"],
  [/^Время этапа завершилось: (.+)$/, (_match, phase) => "Bosqich vaqti tugadi: " + phase],
  [/^АУДИТОРИЯ (\d+)$/, (_match, n) => "XONA " + n],
  [/^Игра (\d+)$/, (_match, n) => "O‘yin " + n],
  [/^Подтвердить игру (\d+)$/, (_match, n) => "O‘yinni tasdiqlash " + n],
  [/^СЦЕНАРИЙ \/ ИГРА (\d+)$/, (_match, n) => "SSENARIY / O‘YIN " + n],
  [/^(\d+) \/ 5 команд$/, (_match, n) => n + " / 5 ta jamoa"],
  [/^Показано: (\d+) из (\d+)$/, (_match, n, total) => "Ko‘rsatilmoqda: " + n + " / " + total],
  [/^Выбрано: (\d+) \/ 8$/, (_match, n) => "Tanlandi: " + n + " / 8"],
  [/^Удалить команду «(.+)»\?$/, (_match, name) => "«" + name + "» jamoasini o‘chirasizmi?"],
  [/^Назначения для игры (\d+) уже подтверждены\. Сначала разблокируйте их\.$/, (_match, n) => n + "-o‘yin ssenariylari tasdiqlangan. Avval ularni qulfdan chiqaring."],
  [/^Подтвердить назначение сценариев для игры (\d+)\? После этого изменения будут заблокированы\.$/, (_match, n) => n + "-o‘yin ssenariylari tayinlansinmi? Shundan so‘ng o‘zgartirishlar bloklanadi."],
  [/^Разблокировать назначение сценариев для игры (\d+)\?$/, (_match, n) => n + "-o‘yin ssenariylarini qulfdan chiqarasizmi?"],
  [/^Сбросить таймер аудитории (.+)\?$/, (_match, room) => room + " xonasi taymerini qayta tiklaysizmi?"],
  [/^Установить этап «(.+)»\? Текущий отсчёт остановится\.$/, (_match, phase) => "«" + phase + "» bosqichini o‘rnatasizmi? Joriy hisob to‘xtaydi."],
];

let currentLanguage: Language = "ru";
let originalAlert: typeof window.alert | undefined;
let originalConfirm: typeof window.confirm | undefined;

const originalTextByNode = new WeakMap<Node, string>();
const lastTextByNode = new WeakMap<Node, string>();
const originalAttributesByNode = new WeakMap<Element, Map<string, string>>();
const lastAttributesByNode = new WeakMap<Element, Map<string, string>>();

export function translateText(value: string, language: Language): string {
  if (language === "ru") return value;
  const trimmed = value.trim();
  const normalized = trimmed.replace(/\s+/g, " ");
  const translated = dictionary[normalized];
  if (translated) return value.replace(trimmed, translated);
  for (const [pattern, replace] of patterns) {
    if (pattern.test(normalized)) {
      return value.replace(trimmed, normalized.replace(pattern, replace));
    }
  }
  return value;
}

export function watchLanguage(language: Language): () => void {
  const translateNode = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const current = node.textContent ?? "";
      const lastApplied = lastTextByNode.get(node);
      if (!originalTextByNode.has(node) || (lastApplied !== undefined && current !== lastApplied)) {
        originalTextByNode.set(node, current);
      }
      const original = originalTextByNode.get(node) ?? current;
      const next = translateText(original, language);
      if (next !== current) node.textContent = next;
      lastTextByNode.set(node, next);
    }

    if (node instanceof HTMLElement) {
      let originals = originalAttributesByNode.get(node);
      if (!originals) {
        originals = new Map<string, string>();
        originalAttributesByNode.set(node, originals);
      }
      let lastApplied = lastAttributesByNode.get(node);
      if (!lastApplied) {
        lastApplied = new Map<string, string>();
        lastAttributesByNode.set(node, lastApplied);
      }
      for (const attribute of ["placeholder", "title", "aria-label"]) {
        const current = node.getAttribute(attribute);
        if (current === null) continue;
        const last = lastApplied.get(attribute);
        if (!originals.has(attribute) || (last !== undefined && current !== last)) {
          originals.set(attribute, current);
        }
        const original = originals.get(attribute) ?? current;
        const next = translateText(original, language);
        if (next !== current) node.setAttribute(attribute, next);
        lastApplied.set(attribute, next);
      }
    }
  };

  const scan = (root: Node) => {
    translateNode(root);
    root.childNodes.forEach(scan);
  };

  if (typeof document !== "undefined" && document.body) scan(document.body);

  const observer = typeof document !== "undefined" && document.body
    ? new MutationObserver((records) => {
        records.forEach((record) => {
          if (record.type === "characterData" || record.type === "attributes") {
            translateNode(record.target);
          }
          record.addedNodes.forEach(scan);
        });
      })
    : null;

  observer?.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["placeholder", "title", "aria-label"],
  });

  currentLanguage = language;
  if (typeof window !== "undefined" && !originalAlert && !originalConfirm) {
    originalAlert = window.alert.bind(window);
    originalConfirm = window.confirm.bind(window);
    window.alert = (message?: any) =>
      originalAlert?.(translateText(String(message ?? ""), currentLanguage));
    window.confirm = (message?: string) =>
      originalConfirm ? originalConfirm(translateText(String(message ?? ""), currentLanguage)) : false;
  }

  return () => {
    observer?.disconnect();
  };
}
