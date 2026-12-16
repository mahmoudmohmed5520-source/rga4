/**
 * قاموس النصوص الرسمي للغة العربية (الأساسية والافتراضية) — RGA3 — راجع.
 * كل نصوص واجهة التطبيق تُقرأ من هذا الملف، وأي نص جديد في المهام القادمة يُضاف هنا
 * بدلًا من كتابته مباشرة داخل المكونات، تمهيدًا لدعم لغات إضافية بعد المرحلة الأولى.
 */
export const AR_STRINGS = {
  app: {
    name: 'RGA3 — راجع',
  },
  common: {
    phase1SectionLabel: 'قسم المرحلة الأولى',
    backToHome: 'العودة إلى الرئيسية',
    save: 'حفظ',
    saving: 'جارٍ الحفظ...',
    cancel: 'إلغاء',
    edit: 'تعديل',
    delete: 'حذف',
    confirmDelete: 'تأكيد الحذف',
    add: 'إضافة',
    optional: 'اختياري',
    none: 'بدون',
    notSpecified: 'غير محدد',
    minutesUnit: 'دقيقة',
    hoursUnit: 'ساعة',
    clear: 'مسح',
    today: 'اليوم',
  },
  dateInput: {
    formatHint: 'الصيغة: سنة-شهر-يوم (مثال: 2026-12-17)',
    invalidFormatHint: 'صيغة التاريخ غير صالحة — اكتب YYYY-MM-DD (مثال: 2026-12-17).',
    openCalendarAria: 'فتح التقويم لاختيار التاريخ',
    prevMonthAria: 'الشهر السابق',
    nextMonthAria: 'الشهر التالي',
    calendarDialogAria: 'اختيار تاريخ من التقويم',
  },
  weekdays: {
    full: {
      sunday: 'الأحد',
      monday: 'الاثنين',
      tuesday: 'الثلاثاء',
      wednesday: 'الأربعاء',
      thursday: 'الخميس',
      friday: 'الجمعة',
      saturday: 'السبت',
    },
    short: {
      sunday: 'أحد',
      monday: 'اثنين',
      tuesday: 'ثلاثاء',
      wednesday: 'أربعاء',
      thursday: 'خميس',
      friday: 'جمعة',
      saturday: 'سبت',
    },
  },
  nav: {
    mainNavAria: 'التنقل الرئيسي',
    mobileNavAria: 'شريط التنقل السفلي',
    mobileMenuAria: 'قائمة التنقل',
    openMenuAria: 'فتح قائمة التنقل',
    closeMenuAria: 'إغلاق قائمة التنقل',
    quickActionManageTasks: 'إدارة المهام',
    quickActionSubjects: 'المواد والدروس',
    mobileLabels: {
      home: 'الرئيسية',
      plan: 'الخطة',
      subjects: 'المواد',
      tasks: 'المهام',
      calendar: 'التقويم',
      settings: 'الإعدادات',
    },
  },
  sections: {
    home: {
      label: 'الرئيسية',
      description:
        'ملخص اليوم، المهمة الحالية، المهام الأساسية المتبقية، تقدم اليوم، الخطة الأسبوعية، والتراكمات.',
      plannedTaskLabel: 'المهمة 9أ',
    },
    plan: {
      label: 'الخطة الدراسية',
      description:
        'الخطة الأسبوعية المرنة (من السبت إلى الجمعة) واقتراحات إعادة الجدولة.',
      plannedTaskLabel: 'المهمة 9ج',
    },
    subjects: {
      label: 'المواد والدروس',
      description:
        'إدارة المواد الدراسية والفصول والوحدات والدروس وجدول الحصص الأسبوعي المتكرر.',
      plannedTaskLabel: 'المهمتان 5 و6',
    },
    tasks: {
      label: 'المهام',
      description:
        'المهام والواجبات والامتحانات ومتابعة الإنجاز والفهم وفق حالات الدرس السبع.',
      plannedTaskLabel: 'المهمة 7',
    },
    calendar: {
      label: 'التقويم',
      description:
        'عرض أسبوعي وشهري للدروس المتكررة والاستثناءات والمهام بتوقيت القاهرة.',
      plannedTaskLabel: 'المهمة 9ج',
    },
    settings: {
      label: 'الإعدادات',
      description:
        'الملف الدراسي، حالة التخزين المحلي الدائم، والنسخ الاحتياطي JSON.',
      plannedTaskLabel: 'المهمتان 4 و10',
    },
  },
  topBar: {
    todayLabel: 'اليوم (القاهرة):',
    currentWeekLabel: 'الأسبوع الحالي:',
  },
  alerts: {
    dbErrorTitle: 'تنبيه قاعدة البيانات المحلية',
    viewSettingsDetails: 'عرض التفاصيل في الإعدادات',
    persistenceWarningTitle: 'التخزين الدائم غير مُفعّل في المتصفح',
    storageDetailsAction: 'تفاصيل التخزين',
    dismissAlert: 'إخفاء التنبيه',
  },
  home: {
    dailyAssistantTitle: 'رسالة المساعد اليومية',
    dailyAssistantEmptyMessage:
      'أهلًا بك في RGA3 — راجع! لسه ما سجلناش مواد أو مهام لحد دلوقتي. أول خطوة نعملها هي إضافة موادك ودروسك علشان نرتب خطة الأسبوع بوضوح من غير ما يتراكم علينا حاجة.',
    startAddSubjects: 'ابدأ بإضافة المواد',
    currentTaskTitle: 'المهمة الحالية',
    currentTaskEmpty:
      'لا توجد مهمة نشطة حاليًا. عند إضافة مهامك، سيحدد المساعد المهمة الأولى وفق الأولوية.',
    goToTasks: 'الانتقال إلى المهام',
    todayProgressTitle: 'تقدم اليوم',
    completedTasksCountLabel: 'المهام المكتملة',
    completionRateLabel: 'نسبة الإنجاز',
    remainingTasksTitle: 'المهام الأساسية المتبقية',
    remainingTasksEmpty: 'لا توجد مهام متبقية لليوم حتى الآن.',
    backlogTitle: 'التراكمات المهمة',
    backlogEmpty: 'لا توجد دروس أو مهام متراكمة مسجلة حاليًا.',
    weeklySummaryTitle: 'ملخص الخطة الأسبوعية',
    weeklySummarySubtitle:
      'الأسبوع الدراسي يبدأ يوم السبت وينتهي يوم الجمعة بتوقيت القاهرة.',
    viewStudyPlan: 'عرض الخطة الدراسية',
  },
  settings: {
    appearanceHeading: 'المظهر العام والألوان',
    appearanceSubtitle:
      'الوضع الداكن الفحمي الهادئ مع لمسات الخمري والذهبي هو المظهر الافتراضي، ويمكنك التبديل إلى الوضع الفاتح في أي وقت مع حفظ اختيارك محليًا.',
    themeLabel: 'اختر مظهر الواجهة',
    themeDarkOption: 'الوضع الغامق (الافتراضي)',
    themeLightOption: 'الوضع الفاتح',
    themeCurrentLabel: 'المظهر المفعّل حاليًا:',
    themeSavedNotice: 'تم حفظ اختيار المظهر في قاعدة البيانات المحلية.',
    storageHeading: 'قاعدة البيانات المحلية والتخزين الدائم',
    recheckPersistence: 'إعادة فحص التخزين الدائم',
    checkingPersistence: 'جارٍ الفحص...',
    dbStatusLabel: 'حالة قاعدة IndexedDB (Dexie)',
    dbOpening: 'جارٍ الفتح...',
    dbConnected: (databaseName: string, schemaVersion: number) =>
      `متصلة وجاهزة (${databaseName} · الإصدار ${schemaVersion})`,
    dbOpenFailed: 'تعذّر فتح قاعدة البيانات',
    persistenceStatusLabel: 'حالة التخزين الدائم (navigator.storage.persist)',
    persistenceChecking: 'جارٍ الفحص...',
    persistenceGranted: 'مُفعّل (محمي)',
    persistenceDenied: 'غير مُفعّل (مرفوض من المتصفح)',
    persistenceUnsupported: 'غير مدعوم في هذا المتصفح',
    persistenceError: 'تعذّر التحقق',
    quotaUsageLabel: 'المساحة المستخدمة / المتاحة تقريبًا',
    calculatingQuota: 'جارٍ الحساب...',
    registeredTablesLabel: 'الجداول المسجلة في db.tables',
    savedTimeZoneLabel: 'المنطقة الزمنية المحفوظة في القاعدة (appSettings)',
    savedWeekStartLabel: 'بداية الأسبوع المحفوظة في القاعدة (appSettings)',
    settingLoading: 'جارٍ القراءة من القاعدة...',
    settingNotFound: 'غير مسجلة في جدول appSettings',
    weekStartDayFormatted: (dayName: string, dayIndex: number) =>
      `${dayName} (رقم ${dayIndex})`,
    backupSectionTitle: 'النسخ الاحتياطي والاستيراد (JSON)',
    backupSectionLead: 'تم بناء دالة التصدير التلقائي الشاملة عبر',
    backupSectionTail:
      'في طبقة قاعدة البيانات بحيث تشمل أي جداول مستقبلية تلقائيًا دون تعديل. ستُضاف واجهة تنزيل الملف والاستيراد الآمن مع التحقق وحذف البيانات في المهمة 10.',
  },
  storage: {
    unsupportedBrowser:
      'المتصفح الحالي لا يدعم واجهة التخزين الدائم (Storage API). يُنصح بأخذ نسخة احتياطية JSON بانتظام.',
    alreadyPersisted:
      'التخزين الدائم مُفعّل؛ لن يحذف المتصفح بيانات التطبيق تلقائيًا في الظروف المعتادة.',
    persistApiUnsupported:
      'لا يدعم هذا المتصفح طلب التخزين الدائم (navigator.storage.persist). احتفظ بنسخة احتياطية JSON دوريًا.',
    granted:
      'وافق المتصفح على منح التخزين الدائم لحماية بياناتك المحلية.',
    denied:
      'لم يمنح المتصفح إذن التخزين الدائم؛ قد تُحذف بيانات IndexedDB عند امتلاء مساحة الجهاز. يُنصح بتصدير نسخة احتياطية JSON دوريًا.',
    checkError:
      'تعذّر التحقق من حالة التخزين الدائم في المتصفح. لا تقلق، يمكنك المتابعة مع الحرص على النسخ الاحتياطي JSON.',
    bytesUnavailable: 'غير متاح',
    formatBytes: (
      value: string | number,
      unit: 'بايت' | 'كيلوبايت' | 'ميجابايت' | 'جيجابايت',
    ) => `${value} ${unit}`,
  },
  db: {
    quotaExceededError:
      'مساحة التخزين المتاحة للمتصفح ممتلئة. يُرجى تفريغ مساحة أو تصدير نسخة احتياطية فورًا.',
    blockedOrPrivateError:
      'تعذّر فتح قاعدة البيانات المحلية IndexedDB (قد يكون المتصفح في وضع التصفح الخاص أو يمنع التخزين المحلي).',
    genericOpenError:
      'حدث خطأ أثناء تهيئة قاعدة البيانات المحلية IndexedDB. تحقق من إعدادات المتصفح دون فقدان بقية الواجهة.',
  },
  curriculum: {
    pageLoading: 'جارٍ تحميل الملف الدراسي والمواد من قاعدة البيانات...',
    profileTitle: 'الملف الدراسي والأهداف',
    profileSubtitle:
      'بيانات مرحلتك الدراسية وأهدافك اليومية والأسبوعية تُحفظ محليًا في IndexedDB.',
    profileStageLabel: 'المرحلة الدراسية',
    profileStagePlaceholder: 'مثال: المرحلة الثانوية',
    profileGradeLabel: 'الصف الدراسي',
    profileGradePlaceholder: 'مثال: الصف الثالث الثانوي',
    profileSystemLabel: 'النظام التعليمي',
    profileSystemPlaceholder: 'مثال: عام / لغات / أزهري',
    profileDailyTargetLabel: 'الهدف اليومي للدراسة (بالدقائق)',
    profileWeeklyTargetLabel: 'الهدف الأسبوعي للدراسة (بالساعات)',
    profileSaveButton: 'حفظ الملف الدراسي',
    profileSavedNotice: 'تم حفظ بيانات الملف الدراسي في قاعدة البيانات المحلية.',
    subjectsTitle: 'المواد الدراسية',
    subjectsSubtitle:
      'أضف موادك الدراسية، ثم قسّم كل مادة إلى وحدات ودروس مع متابعة حالتها السبع.',
    addSubjectTitle: 'إضافة مادة جديدة',
    editSubjectTitle: 'تعديل المادة',
    subjectNameLabel: 'اسم المادة',
    subjectNamePlaceholder: 'مثال: الفيزياء',
    subjectDifficultyLabel: 'مستوى الصعوبة (اختياري)',
    subjectNotesLabel: 'ملاحظات (اختياري)',
    subjectNotesPlaceholder: 'أي ملاحظات عن المنهج أو المدرس',
    subjectAddButton: 'إضافة المادة',
    subjectSaveButton: 'حفظ تعديل المادة',
    subjectEmptyState:
      'لا توجد مواد دراسية مضافة بعد. ابدأ بإضافة أول مادة لترتيب وحداتك ودروسك.',
    subjectEmptyCta: 'إضافة أول مادة',
    subjectDeleteWarning: (subjectName: string, unitCount: number, lessonCount: number) =>
      `سيتم حذف مادة "${subjectName}" نهائيًا مع ${unitCount} وحدة و${lessonCount} درس مرتبط بها.`,
    subjectDeletedNotice: 'تم حذف المادة ووحداتها ودروسها بنجاح.',
    subjectSavedNotice: 'تم حفظ المادة بنجاح.',
    difficultyLabels: {
      unspecified: 'غير محدد',
      easy: 'سهلة',
      medium: 'متوسطة',
      hard: 'صعبة',
    },
    subjectStatsLine: (unitCount: number, lessonCount: number, masteredCount: number) =>
      `${unitCount} وحدة · ${lessonCount} درس · ${masteredCount} متقن`,
    progressStatusPrefix: 'التقدم:',
    noLessonsProgressLabel: 'لا توجد دروس',
    subjectProgressPercent: (percent: number) => `${percent}%`,
    selectedSubjectHeader: (subjectName: string) => `تفاصيل مادة: ${subjectName}`,
    unitsTitle: 'الفصول والوحدات',
    unitTitleLabel: 'اسم الوحدة / الفصل',
    unitTitlePlaceholder: 'مثال: الفصل الأول — التيار الكهربي',
    unitOrderLabel: 'ترتيب الوحدة',
    unitAddButton: 'إضافة وحدة',
    unitEditButton: 'تعديل الوحدة',
    unitSaveButton: 'حفظ الوحدة',
    unitsEmptyState:
      'لا توجد وحدات مسجلة لهذه المادة. يمكنك إضافة وحدة أو إضافة دروس مباشرة للمادة.',
    unitEmptyCta: 'إضافة أول وحدة',
    unitDeleteWarning: (unitTitle: string, lessonCount: number) =>
      `سيتم حذف وحدة "${unitTitle}" مع ${lessonCount} درس بداخلها.`,
    unitDeletedNotice: 'تم حذف الوحدة ودروسها.',
    unitSavedNotice: 'تم حفظ الوحدة بنجاح.',
    lessonsTitle: 'الدروس',
    addLessonTitle: 'إضافة درس جديد',
    editLessonTitle: 'تعديل الدرس',
    lessonTitleLabel: 'اسم الدرس',
    lessonTitlePlaceholder: 'مثال: قانون أوم للدوائر المغلقة',
    lessonUnitLabel: 'الوحدة (اختياري)',
    lessonNoUnitOption: 'درس عام بدون وحدة محددة',
    lessonStatusLabel: 'حالة الدرس',
    lessonImportanceLabel: 'أهمية الدرس',
    importanceLabels: {
      normal: 'عادي',
      important: 'مهم',
      light: 'خفيف',
    },
    lessonTargetDateLabel: 'التاريخ المستهدف (اختياري · YYYY-MM-DD)',
    lessonTargetTimeLabel: 'الساعة (اختياري · HH:mm)',
    lessonEstimatedMinutesLabel: 'الوقت التقديري (دقائق · اختياري)',
    lessonNotesLabel: 'ملاحظات الدرس (اختياري)',
    lessonAddButton: 'إضافة الدرس',
    lessonSaveButton: 'حفظ تعديل الدرس',
    lessonsEmptyState: 'لا توجد دروس مسجلة في هذه المادة بعد.',
    lessonEmptyCta: 'إضافة أول درس',
    lessonDeleteWarning: (lessonTitle: string) =>
      `هل تريد حذف درس "${lessonTitle}"؟`,
    lessonDeletedNotice: 'تم حذف الدرس.',
    lessonSavedNotice: 'تم حفظ الدرس بنجاح.',
    lessonStatusUpdatedNotice: 'تم تحديث حالة الدرس.',
    lessonDateHint:
      'التاريخ يُحفظ بصيغة اليوم الكامل YYYY-MM-DD، ولا يُحفظ الوقت إلا إذا حددته صراحةً.',
    lessonDefaultStatusHint: 'الحالة الافتراضية لأي درس جديد هي: لم يبدأ.',
    lessonStatuses: {
      notStarted: 'لم يبدأ',
      inProgress: 'قيد الدراسة',
      lectureWatched: 'تمت مشاهدة المحاضرة',
      studiedAndUnderstood: 'تمت المذاكرة والفهم',
      exercisesSolved: 'تم حل التدريبات',
      needsReview: 'يحتاج إلى مراجعة',
      mastered: 'مكتمل ومتقن',
    },
    validation: {
      stageRequired: 'يرجى إدخال المرحلة الدراسية.',
      gradeRequired: 'يرجى إدخال الصف الدراسي.',
      educationSystemRequired: 'يرجى إدخال النظام التعليمي.',
      invalidDailyTarget:
        'الهدف اليومي يجب أن يكون عددًا صحيحًا بين 15 و960 دقيقة.',
      invalidWeeklyTarget:
        'الهدف الأسبوعي يجب أن يكون رقمًا بين 1 و100 ساعة.',
      subjectNameRequired: 'يرجى إدخال اسم المادة.',
      duplicateSubjectName: 'يوجد بالفعل مادة مسجلة بهذا الاسم.',
      invalidDifficulty: 'مستوى الصعوبة المحدد غير صالح.',
      subjectNotFound: 'المادة المحددة غير موجودة.',
      unitTitleRequired: 'يرجى إدخال اسم الوحدة أو الفصل.',
      invalidUnitOrder: 'ترتيب الوحدة يجب أن يكون عددًا صحيحًا موجبًا (1 فأكثر).',
      unitNotFound: 'الوحدة المحددة غير موجودة.',
      unitSubjectMismatch: 'الوحدة المختارة لا تتبع المادة المحددة.',
      lessonTitleRequired: 'يرجى إدخال اسم الدرس.',
      invalidLessonStatus: 'حالة الدرس المختارة غير معتمدة.',
      invalidLessonImportance:
        'أهمية الدرس المختارة غير صالحة (المعتمد: عادي، مهم، خفيف).',
      invalidTargetDate: 'صيغة التاريخ المستهدف غير صالحة (المتوقع YYYY-MM-DD).',
      invalidTargetTime: 'صيغة الوقت غير صالحة (المتوقع HH:mm).',
      timeWithoutDate: 'لا يمكن تحديد ساعة للدرس دون تحديد التاريخ المستهدف.',
      invalidEstimatedMinutes:
        'الوقت التقديري يجب أن يكون عددًا صحيحًا بين 1 و600 دقيقة.',
      lessonNotFound: 'الدرس المحدد غير موجود.',
    },
  },
  subjectsTabs: {
    tabListAria: 'أقسام إدارة المواد والجدول',
    curriculumTab: 'المواد والوحدات والدروس',
    weeklyScheduleTab: 'جدول الدروس الأسبوعي',
  },
  weeklySchedule: {
    pageLoading: 'جارٍ تحميل جدول الدروس الأسبوعي من قاعدة البيانات...',
    sectionTitle: 'جدول الدروس الأسبوعي المتكرر',
    sectionSubtitle:
      'أضف دروسك المتكررة أسبوعيًا حسب الأيام، وعدّل أو ألغِ موعدًا واحدًا أو أضف درسًا استثنائيًا دون التأثير على الأسبوع القادم.',
    settingsBannerLabel: (timeZone: string, weekStartDayName: string) =>
      `إعدادات التقويم المحفوظة: المنطقة الزمنية (${timeZone}) · بداية الأسبوع (${weekStartDayName})`,
    settingsMissingWarning:
      'تعذّر قراءة إعدادات التوقيت أو بداية الأسبوع من قاعدة البيانات؛ تأكد من حالة القاعدة في الإعدادات.',
    noSubjectsWarning:
      'أضف مادة واحدة على الأقل في تبويب «المواد والوحدات والدروس» قبل إضافة حصص متكررة أو استثنائية.',
    recurringFormAddTitle: 'إضافة درس متكرر أسبوعيًا',
    recurringFormEditTitle: 'تعديل قاعدة الدرس المتكرر',
    subjectLabel: 'المادة',
    subjectPlaceholder: 'اختر المادة',
    lessonTitleLabel: 'اسم الدرس أو نوعه',
    lessonTitlePlaceholder: 'مثال: شرح الفيزياء / حصة مراجعة',
    teacherNameLabel: 'اسم المدرس (اختياري)',
    teacherNamePlaceholder: 'مثال: أ. محمود حسن',
    daysOfWeekLabel: 'الأيام التي يتكرر فيها الدرس',
    timeLabel: 'الساعة (اختياري · HH:mm)',
    timeHint:
      'إذا لم تحدد ساعة، يُخزن الموعد كتاريخ يوم كامل (YYYY-MM-DD) دون ساعة محددة.',
    notesLabel: 'ملاحظات (اختياري)',
    notesPlaceholder: 'مثال: أونلاين أو سنتر / حل واجب الفصل الأول',
    addRecurringButton: 'إضافة درس متكرر',
    saveRecurringButton: 'حفظ تعديل التكرار',
    recurringSavedNotice: 'تم حفظ قاعدة الدرس المتكرر في قاعدة البيانات.',
    recurringDeletedNotice: 'تم حذف قاعدة الدرس المتكرر واستثناءاتها.',
    recurringListTitle: 'قواعد الدروس المتكررة',
    recurringListEmpty: 'لا توجد دروس متكررة مضافة بعد.',
    recurringEmptyCta: 'إضافة أول درس متكرر',
    recurringDeleteWarning: (lessonTitle: string) =>
      `سيتم حذف قاعدة تكرار "${lessonTitle}" مع أي استثناءات مرتبطة بها.`,
    weekViewTitle: 'جدول الأسبوع',
    prevWeekButton: 'الأسبوع السابق',
    currentWeekButton: 'الأسبوع الحالي',
    nextWeekButton: 'الأسبوع التالي',
    weekRangeSummary: (start: string, end: string) => `${start} إلى ${end}`,
    addOneOffTitle: 'إضافة درس استثنائي ليوم محدد',
    addOneOffButton: 'إضافة درس استثنائي',
    oneOffDateLabel: 'تاريخ اليوم (YYYY-MM-DD)',
    oneOffAddedNotice: 'تمت إضافة الدرس الاستثنائي لهذا اليوم فقط دون تكرار أسبوعي.',
    oneOffAddedWithDate: (
      lessonTitle: string,
      arabicDate: string,
      isoDate: string,
      weekChanged: boolean,
    ) =>
      weekChanged
        ? `تمت إضافة «${lessonTitle}» ليوم ${arabicDate} (${isoDate}) دون تكرار، وانتقل العرض إلى أسبوعه.`
        : `تمت إضافة «${lessonTitle}» ليوم ${arabicDate} (${isoDate}) دون تكرار أسبوعي.`,
    dayEmptyLabel: 'لا توجد حصص مجدولة في هذا اليوم.',
    fullDayLabel: 'يوم كامل (بدون ساعة محددة)',
    sourceLabels: {
      recurring: 'متكرر',
      modified: 'معدّل لهذا الموعد',
      added: 'استثنائي',
    },
    editOccurrenceAction: 'تعديل هذا الموعد فقط',
    closeEditOccurrenceAction: 'إغلاق التعديل',
    cancelOccurrenceAction: 'إلغاء هذا الموعد فقط',
    restoreOccurrenceAction: 'استعادة الموعد',
    deleteAddedOccurrenceAction: 'حذف الدرس الاستثنائي',
    occurrenceModifiedNotice:
      'تم حفظ تعديل هذا الموعد فقط ولن يتأثر موعد الأسبوع القادم.',
    occurrenceModifiedWithDate: (
      arabicDate: string,
      isoDate: string,
      weekChanged: boolean,
    ) =>
      weekChanged
        ? `تم حفظ تعديل هذا الموعد ليوم ${arabicDate} (${isoDate}) دون التأثير على الأسبوع القادم، وانتقل العرض إلى أسبوعه.`
        : `تم حفظ تعديل هذا الموعد ليوم ${arabicDate} (${isoDate}) دون التأثير على الأسبوع القادم.`,
    occurrenceCancelledNotice:
      'تم إلغاء هذا الموعد فقط ولن تتأثر الأسابيع القادمة.',
    occurrenceRestoredNotice: 'تمت استعادة الموعد إلى حالته المتكررة.',
    occurrenceDeletedNotice: 'تم حذف الدرس الاستثنائي.',
    actionFailedGeneric:
      'تعذّر إتمام الإجراء في قاعدة البيانات المحلية. حاول مرة أخرى.',
    modifyOccurrenceTitle: (lessonTitle: string, originalDate: string) =>
      `تعديل موعد "${lessonTitle}" (${originalDate}) لهذا الأسبوع فقط`,
    overrideDateLabel: 'التاريخ البديل للموعد (YYYY-MM-DD)',
    saveOccurrenceEditButton: 'حفظ تعديل هذا الموعد',
    cancelledSectionTitle: 'المواعيد الملغاة في هذا الأسبوع',
    cancelledMarker: 'ملغى لهذا اليوم فقط',
    dstNonExistentMarker:
      'الوقت غير موجود في هذا اليوم بسبب تغيير الساعة (لم يُغيَّر تلقائيًا؛ يمكنك تعديل هذا الموعد أو إلغاؤه).',
    dstRepeatedMarker:
      'يتكرر هذا الوقت اليوم بسبب تغيير الساعة (يُعرض الحدوث الأول فقط).',
    validation: {
      subjectRequired: 'يرجى اختيار المادة.',
      subjectNotFound: 'المادة المحددة غير موجودة.',
      lessonTitleRequired: 'يرجى إدخال اسم الدرس أو نوعه.',
      daysRequired: 'يرجى اختيار يوم واحد على الأقل لتكرار الدرس.',
      invalidDayIndex: 'يوم الأسبوع المحدد غير صالح.',
      invalidTimeFormat: 'صيغة الساعة غير صالحة (المتوقع HH:mm مثل 16:30).',
      invalidDateFormat: 'صيغة التاريخ غير صالحة (المتوقع YYYY-MM-DD).',
      nonExistentDstTime:
        'الوقت المحدد غير موجود في هذا اليوم بسبب انتقال التوقيت الصيفي.',
      recurringNotFound: 'الدرس المتكرر المحدد غير موجود.',
      exceptionDateMismatch:
        'التاريخ الأصلي المحدد لا يقع ضمن أيام تكرار هذا الدرس.',
      exceptionNotFound: 'الاستثناء المطلوب غير موجود.',
    },
  },
  tasks: {
    sectionTitle: 'إدارة المهام والواجبات والامتحانات',
    sectionSubtitle:
      'نظّم مهامك وواجباتك وامتحاناتك واربطها بالمواد والدروس، وسجّل متابعة الفهم والوقت الفعلي بعد إتمام كل مهمة.',
    recordingOnlyBanner:
      'ملاحظة المرحلة الأولى: الوقت الفعلي وإجابات المتابعة تُحفظ محليًا في جدول performanceLogs للتسجيل فقط، ولا تُستخدم في حساب الأولويات أو التخطيط الآن.',
    pageLoading: 'جارٍ تحميل المهام وسجلات الأداء من قاعدة البيانات...',
    settingsBannerLabel: (timeZone: string) =>
      `المنطقة الزمنية المحفوظة للتحقق من المواعيد: ${timeZone}`,
    summary: {
      total: 'الإجمالي',
      pending: 'قيد الانتظار',
      completed: 'مكتملة',
      deferred: 'مؤجلة',
      exams: 'امتحانات',
    },
    types: {
      task: 'مهمة',
      homework: 'واجب',
      exam: 'امتحان',
    },
    statuses: {
      pending: 'قيد الانتظار',
      completed: 'مكتملة',
      deferred: 'مؤجلة',
    },
    dueStates: {
      overdue: 'متأخرة عن الموعد',
      today: 'موعدها اليوم',
      upcoming: 'قادمة',
      undated: 'بلا موعد',
      completed: 'منجزة',
    },
    form: {
      addTitle: 'إضافة مهمة أو واجب أو امتحان',
      editTitle: 'تعديل المهمة',
      typeLabel: 'النوع',
      titleLabel: 'عنوان المهمة / الواجب / الامتحان',
      titlePlaceholder: 'مثال: حل تدريبات قانون أوم / امتحان الفصل الأول',
      subjectLabel: 'المادة (اختياري)',
      noSubjectOption: 'عامة (بدون مادة محددة)',
      lessonLabel: 'الدرس المرتبط (اختياري)',
      noLessonOption: 'بدون درس محدد',
      selectSubjectFirstHint: 'اختر مادة أولًا لعرض دروسها وربط المهمة بدرس.',
      noLessonsInSubjectHint: 'لا توجد دروس مسجلة في هذه المادة بعد.',
      dueDateLabel: 'تاريخ الاستحقاق (اختياري · YYYY-MM-DD)',
      examDueDateLabel: 'تاريخ الامتحان (مطلوب · YYYY-MM-DD)',
      dueDateOptionalHint:
        'اتركه فارغًا إذا لا يوجد موعد محدد (تظهر «بلا موعد» وتأتي بعد المهام المؤرخة).',
      examDueDateRequiredHint:
        'تاريخ الامتحان إلزامي لأن محرك الأولويات يعتمد عليه.',
      dueTimeLabel: 'الساعة (اختياري · HH:mm)',
      estimatedMinutesLabel: 'الوقت التقديري (دقائق · اختياري)',
      estimatedMinutesPlaceholder: 'مثال: 45',
      notesLabel: 'ملاحظات (اختياري)',
      notesPlaceholder: 'مثال: مراجعة الأمثلة المحلولة أولًا',
      dateRuleHint:
        'الأحداث اليومية تُحفظ كتاريخ فقط (YYYY-MM-DD)، ولا يُحفظ الوقت إلا إذا حددته مرتبطًا بالتاريخ.',
      addButton: 'إضافة',
      saveButton: 'حفظ التعديل',
      cancelEditButton: 'إلغاء التعديل',
    },
    filters: {
      heading: 'قائمة المهام والواجبات والامتحانات',
      typeLabel: 'تصفية حسب النوع',
      statusLabel: 'تصفية حسب الحالة',
      subjectLabel: 'تصفية حسب المادة',
      allTypes: 'كل الأنواع',
      allStatuses: 'كل الحالات',
      allSubjects: 'كل المواد',
      clearFilters: 'مسح التصفية',
      showingCount: (visible: number, total: number) =>
        visible === total
          ? `يعرض ${total} عنصر`
          : `يعرض ${visible} من أصل ${total} عنصر`,
    },
    list: {
      emptyTitle: 'لا توجد مهام أو واجبات أو امتحانات مسجلة بعد.',
      emptySubtitle:
        'ابدأ بإضافة أول مهمة أو واجب أو امتحان من النموذج لمتابعة الإنجاز وحالة الدروس.',
      emptyCta: 'إضافة أول مهمة',
      filteredEmptyTitle: 'لا توجد عناصر تطابق التصفية الحالية.',
      filteredEmptyCta: 'عرض جميع المهام',
      fullDayLabel: 'يوم كامل (بدون ساعة)',
      undatedLabel: 'بلا موعد',
      estimatedMinutesLabel: (minutes: number) => `تقديري: ${minutes} دقيقة`,
      actualMinutesLabel: (minutes: number) => `الوقت الفعلي: ${minutes} دقيقة`,
      linkedLessonLabel: 'الدرس المرتبط:',
      deferCountLabel: (count: number) =>
        count === 1
          ? 'تأجلت مرة'
          : count === 2
            ? 'تأجلت مرتين'
            : `تأجلت ${count} مرات`,
      lessonStatusLabel: 'حالة الدرس (من الحالات السبع):',
      lessonStatusAria: (lessonTitle: string) =>
        `تغيير حالة درس ${lessonTitle}`,
      lessonStatusDisabledWhileCompletingHint:
        'يُحدَّد تغيير حالة الدرس من نموذج المتابعة المفتوح أدناه.',
      deletedSubjectFallback: 'مادة محذوفة',
      deletedLessonFallback: 'درس محذوف',
      completeAction: 'إتمام وتسجيل المتابعة',
      closeCompleteAction: 'إغلاق المتابعة',
      deferAction: 'تأجيل',
      reopenAction: 'إعادة للانتظار',
      editAction: 'تعديل',
      deleteAction: 'حذف',
      deleteWarning: (title: string) =>
        `هل تريد حذف «${title}»؟ (تبقى سجلات الأداء السابقة محفوظة في السجل).`,
      latestLogHint: (minutes: number, statusAfter?: string) =>
        statusAfter
          ? `آخر تسجيل: ${minutes} دقيقة · حالة الدرس: ${statusAfter}`
          : `آخر تسجيل: ${minutes} دقيقة`,
    },
    followUp: {
      heading: (title: string) => `متابعة بعد إتمام: «${title}»`,
      noAutoMasteryNote:
        'لا ينتقل الدرس تلقائيًا إلى «مكتمل ومتقن» عند إتمام المهمة؛ اختر حالته الحقيقية بعد المذاكرة.',
      actualMinutesLabel: 'الوقت الفعلي المستغرق (بالدقائق · مطلوب)',
      actualMinutesPlaceholder: 'مثال: 40',
      actualMinutesHint: (estimated?: number) =>
        estimated !== undefined
          ? `الوقت التقديري كان ${estimated} دقيقة — أدخل الوقت الفعلي الحقيقي.`
          : 'أدخل الوقت الفعلي الحقيقي بالدقائق (من 1 إلى 1440).',
      lessonStatusLabel: 'حالة الدرس بعد الإتمام (مطلوب)',
      currentLessonStatusHint: (lessonTitle: string, status: string) =>
        `الدرس: «${lessonTitle}» · الحالة الحالية: ${status}`,
      noLinkedLessonNote:
        'هذه المهمة غير مرتبطة بدرس؛ لن تتغير حالة أي درس عند حفظ المتابعة.',
      deletedLinkedLessonNote:
        'الدرس المرتبط بهذه المهمة محذوف؛ لن تتغير حالة أي درس عند حفظ المتابعة.',
      questionsLegend: 'أسئلة المتابعة المختصرة (اختيارية)',
      yes: 'نعم',
      no: 'لا',
      questions: {
        understood: 'هل فهمت الدرس؟',
        neededReexplanation: 'هل احتجت إلى إعادة الشرح؟',
        wroteNotes: 'هل كتبت الملاحظات؟',
        solvedExercises: 'هل حللت التدريبات؟',
        unclearPoint: 'هل توجد نقطة غير واضحة؟',
        unclearPointPlaceholder:
          'اكتب النقطة غير الواضحة إن وجدت (مثال: مسألة المقاومة الداخلية)',
        needsReview: 'هل تحتاج إلى مراجعة؟',
      },
      recordingOnlyHint:
        'تُحفظ هذه البيانات محليًا في جدول performanceLogs للتسجيل فقط في المرحلة الأولى.',
      confirmButton: 'تأكيد الإتمام وحفظ المتابعة',
    },
    logs: {
      heading: 'سجل ذاكرة الأداء (performanceLogs)',
      subtitle:
        'سجلات الوقت الفعلي وحالة الدرس وأسئلة المتابعة المحفوظة محليًا (للعرض والتسجيل فقط دون استخدام في التخطيط الآن).',
      empty: 'لا توجد سجلات أداء محفوظة بعد. تظهر هنا فور إتمام أول مهمة.',
      countLabel: (count: number) => `${count} سجل محفوظ`,
      deletedTaskFallback: 'مهمة محذوفة',
      minutesBadge: (minutes: number) => `${minutes} دقيقة فعلية`,
      lessonStatusBadge: (status: string) => `الحالة: ${status}`,
      answerYes: (label: string) => `${label}: نعم`,
      answerNo: (label: string) => `${label}: لا`,
      unclearPointLabel: 'نقطة غير واضحة:',
      shortLabels: {
        understood: 'الفهم',
        neededReexplanation: 'إعادة شرح',
        wroteNotes: 'الملاحظات',
        solvedExercises: 'التدريبات',
        needsReview: 'مراجعة',
      },
    },
    notices: {
      created: (
        typeLabel: string,
        title: string,
        arabicDate: string,
        isoDate: string,
        filtersAdjusted: boolean,
      ) =>
        filtersAdjusted
          ? `تمت إضافة ${typeLabel} «${title}» ليوم ${arabicDate} (${isoDate})، وعُدّلت التصفية تلقائيًا لإظهاره فورًا.`
          : `تمت إضافة ${typeLabel} «${title}» ليوم ${arabicDate} (${isoDate}).`,
      createdUndated: (
        typeLabel: string,
        title: string,
        filtersAdjusted: boolean,
      ) =>
        filtersAdjusted
          ? `تمت إضافة ${typeLabel} «${title}» (بلا موعد)، وعُدّلت التصفية تلقائيًا لإظهاره فورًا.`
          : `تمت إضافة ${typeLabel} «${title}» (بلا موعد).`,
      updated: (
        title: string,
        arabicDate: string,
        isoDate: string,
        filtersAdjusted: boolean,
      ) =>
        filtersAdjusted
          ? `تم حفظ تعديل «${title}» (${arabicDate} · ${isoDate})، وعُدّلت التصفية تلقائيًا لإظهاره.`
          : `تم حفظ تعديل «${title}» (${arabicDate} · ${isoDate}).`,
      updatedUndated: (title: string, filtersAdjusted: boolean) =>
        filtersAdjusted
          ? `تم حفظ تعديل «${title}» (بلا موعد)، وعُدّلت التصفية تلقائيًا لإظهاره.`
          : `تم حفظ تعديل «${title}» (بلا موعد).`,
      completed: (
        title: string,
        actualMinutes: number,
        lessonOutcome:
          | {kind: 'updated'; lessonTitle: string; status: string}
          | {kind: 'unlinked'}
          | {kind: 'deleted'},
        filtersAdjusted: boolean,
      ) => {
        const base =
          lessonOutcome.kind === 'updated'
            ? `تم حفظ المتابعة وتحديث حالة الدرس إلى: ${lessonOutcome.status} (درس «${lessonOutcome.lessonTitle}» · «${title}» · ${actualMinutes} دقيقة في سجل الأداء).`
            : lessonOutcome.kind === 'deleted'
              ? `تم حفظ المتابعة لـ «${title}» (${actualMinutes} دقيقة في سجل الأداء)، ولم تتغير حالة أي درس لأن الدرس المرتبط محذوف.`
              : `تم حفظ المتابعة لـ «${title}» (${actualMinutes} دقيقة في سجل الأداء)، ولم تتغير حالة أي درس لأن هذه المهمة غير مرتبطة بدرس.`;
        return filtersAdjusted
          ? `${base} عُدّلت التصفية لإبقاء المهمة ظاهرة.`
          : base;
      },
      deferred: (title: string, filtersAdjusted: boolean) =>
        filtersAdjusted
          ? `تم تأجيل «${title}»، وعُدّلت التصفية لإبقائه ظاهرًا.`
          : `تم تأجيل «${title}».`,
      reopened: (title: string, filtersAdjusted: boolean) =>
        filtersAdjusted
          ? `تمت إعادة «${title}» إلى قائمة الانتظار، وعُدّلت التصفية لإبقائه ظاهرًا.`
          : `تمت إعادة «${title}» إلى قائمة الانتظار.`,
      deleted: (title: string) => `تم حذف «${title}».`,
      lessonStatusUpdated: (lessonTitle: string, status: string) =>
        `تم تحديث حالة درس «${lessonTitle}» إلى «${status}».`,
      actionFailedGeneric:
        'تعذّر إتمام الإجراء في قاعدة البيانات المحلية. حاول مرة أخرى.',
    },
    validation: {
      titleRequired: 'يرجى إدخال عنوان المهمة أو الواجب أو الامتحان.',
      invalidType: 'نوع العنصر غير صالح (المعتمد: مهمة، واجب، امتحان).',
      invalidStatus: 'حالة المهمة غير صالحة.',
      subjectNotFound: 'المادة المحددة غير موجودة.',
      lessonNotFound: 'الدرس المحدد غير موجود.',
      lessonSubjectMismatch: 'الدرس المختار لا يتبع المادة المحددة.',
      dueDateRequired:
        'تاريخ الامتحان إلزامي؛ يرجى إدخاله بصيغة YYYY-MM-DD.',
      invalidDueDate: 'صيغة التاريخ غير صالحة (المتوقع YYYY-MM-DD).',
      timeWithoutDate: 'لا يمكن تحديد ساعة دون تحديد تاريخ صالح.',
      invalidDueTime: 'صيغة الساعة غير صالحة (المتوقع HH:mm مثل 16:30).',
      nonExistentDstTime:
        'الوقت المحدد غير موجود في هذا اليوم بسبب انتقال التوقيت الصيفي.',
      invalidEstimatedMinutes:
        'الوقت التقديري يجب أن يكون عددًا صحيحًا بين 1 و600 دقيقة.',
      taskNotFound: 'المهمة المطلوبة غير موجودة.',
      actualMinutesInvalid:
        'الوقت الفعلي يجب أن يكون عددًا صحيحًا بين 1 و1440 دقيقة.',
      lessonStatusRequired: 'يرجى اختيار حالة الدرس المرتبط بعد إتمام المهمة.',
      invalidLessonStatus: 'حالة الدرس المختارة غير معتمدة.',
    },
  },
  planning: {
    cardHeading: 'اقتراح البدء الآن',
    cardSubtitle: 'ترتيب مقترح لمساعدتك على التركيز — يمكنك تغييره في أي وقت دون أي تقصير.',
    emptyTitle: 'لا توجد مهام غير مكتملة حاليًا.',
    emptySubtitle: 'أضف أول مهمة أو واجب أو امتحان من النموذج، وسيقترح التطبيق لك المهمة الحالية والتالية تلقائيًا.',
    currentLabel: 'المهمة الحالية',
    nextLabel: 'المهمة التالية',
    noNextTask: 'لا توجد مهمة تالية بعد هذه المهمة.',
    scoreBadge: (score: number, maxScore: number) => `${score} من ${maxScore}`,
    urgentExamBadge: 'امتحان قريب (خلال 3 أيام)',
    manualSwapBadge: 'اختيارك لهذه الجلسة — دون أي تقصير',
    swapToNextButton: 'سأبدأ بالمهمة التالية',
    restoreSuggestedButton: 'العودة للترتيب المقترح',
    swapNotice: (title: string) =>
      `تم تقديم «${title}» لهذه الجلسة فقط دون تسجيل أي تقصير.`,
    restoreNotice: 'تمت العودة إلى الترتيب المقترح حسب الأولوية.',
    remainingTimeLabel: (daysUntilDue: number | null) => {
      if (daysUntilDue === null) {
        return 'بلا موعد';
      }
      if (daysUntilDue < 0) {
        const overdueDays = Math.abs(daysUntilDue);
        if (overdueDays === 1) return 'متأخر يومًا';
        if (overdueDays === 2) return 'متأخر يومين';
        if (overdueDays <= 10) return `متأخر ${overdueDays} أيام`;
        return `متأخر ${overdueDays} يومًا`;
      }
      if (daysUntilDue === 0) return 'اليوم';
      if (daysUntilDue === 1) return 'باقي يوم واحد';
      if (daysUntilDue === 2) return 'باقي يومان';
      if (daysUntilDue <= 10) return `باقي ${daysUntilDue} أيام`;
      return `باقي ${daysUntilDue} يومًا`;
    },
    swapWarnings: {
      timingPhrase: (daysUntilDue: number) => {
        if (daysUntilDue < 0) {
          const overdueDays = Math.abs(daysUntilDue);
          if (overdueDays === 1) return 'فات موعده بيوم واحد';
          if (overdueDays === 2) return 'فات موعده بيومين';
          if (overdueDays <= 10) return `فات موعده بـ ${overdueDays} أيام`;
          return `فات موعده بـ ${overdueDays} يومًا`;
        }
        if (daysUntilDue === 0) return 'موعده اليوم';
        if (daysUntilDue === 1) return 'باقي عليه يوم واحد (غدًا)';
        if (daysUntilDue === 2) return 'باقي عليه يومان';
        if (daysUntilDue <= 10) return `باقي عليه ${daysUntilDue} أيام`;
        return `باقي عليه ${daysUntilDue} يومًا`;
      },
      exam: (title: string, timingPhrase: string) =>
        `تنبيه: ${title} ${timingPhrase} وهو الأهم حاليًا. تقدر تكمل بهذه المهمة، لكن خلّي بالك من موعد الامتحان.`,
      taskWithDate: (
        title: string,
        timingPhrase: string,
        scoreDifference: number,
      ) =>
        `تنبيه: «${title}» ${timingPhrase} وأولويتها أعلى بفرق واضح (${scoreDifference} نقطة). تقدر تكمل بهذه المهمة، لكن خلّي بالك من موعدها.`,
      taskWithoutDate: (title: string, scoreDifference: number) =>
        `تنبيه: «${title}» أولويتها أعلى بفرق واضح (${scoreDifference} نقطة). تقدر تكمل بهذه المهمة، لكن خلّيها في بالك.`,
    },
    prerequisiteBlockedNote: (lessonTitle: string) =>
      `ملاحظة: يعتمد على درس «${lessonTitle}» الذي لم ينتهِ بعد.`,
    backlogLevels: {
      calm: 'التراكم: هادئ',
      mild: 'تراكم بسيط',
      attention: 'تراكم يحتاج انتباهًا',
    },
    backlogSummaryDetail: (overdue: number, deferredOften: number) => {
      const parts: string[] = [];
      if (overdue > 0) {
        parts.push(
          overdue === 1
            ? 'مهمة واحدة متأخرة'
            : overdue === 2
              ? 'مهمتان متأخرتان'
              : `${overdue} مهام متأخرة`,
        );
      }
      if (deferredOften > 0) {
        parts.push(
          deferredOften === 1
            ? 'مهمة مؤجلة مرتين فأكثر'
            : `${deferredOften} مهام مؤجلة مرتين فأكثر`,
        );
      }
      return parts.join(' · ');
    },
    reasons: {
      urgentExamOverdue: (name: string) =>
        `لأن موعد امتحان ${name} قد مرّ ويحتاج إنهاءً فوريًا.`,
      urgentExamToday: (name: string) => `لأن امتحان ${name} اليوم.`,
      urgentExamTomorrow: (name: string) => `لأن امتحان ${name} غدًا.`,
      urgentExamInTwoDays: (name: string) => `لأن امتحان ${name} بعد يومين.`,
      urgentExamInThreeDays: (name: string) => `لأن امتحان ${name} بعد 3 أيام.`,
      upcomingExamDays: (name: string, days: number) =>
        days === 1
          ? `لأن امتحان ${name} غدًا.`
          : days === 2
            ? `لأن امتحان ${name} بعد يومين.`
            : `لأن امتحان ${name} بعد ${days} أيام.`,
      prerequisitePromoted: (nextLessonTitle: string) =>
        `لأنه درس أساسي يفتح عليه درس «${nextLessonTitle}».`,
      prerequisiteUnlocks: 'لأنه درس أساسي يفتح عليه درس لاحق مرتبط به.',
      overdueWithHighBacklog: (subjectOverdueCount: number) =>
        `لأنها متأخرة والمادة عليها ${subjectOverdueCount} مهام متأخرة.`,
      overdueSingle: 'لأنها متأخرة عن موعدها.',
      dueToday: 'لأن موعدها اليوم.',
      deferredThreeOrMore: (count: number) =>
        `لأنها تأجلت ${count} مرات وتحتاج إنهاءها الآن.`,
      deferredTwice: 'لأنها تأجلت مرتين حتى لا تتراكم أكثر.',
      deferredOnce: 'لأنها مؤجلة من قبل.',
      subjectNotStarted: (subjectName: string) =>
        `لأنك لم تبدأ أي درس في مادة «${subjectName}» بعد.`,
      importantTask: 'لأن أهميتها مرتفعة بين مهامك الحالية.',
      weeklyGoal: 'لأنها تساعدك على إتمام هدفك الأسبوعي.',
      undated: 'مهمة بدون تاريخ محدد، وتأتي بعد المهام المؤرخة.',
      defaultHighest: 'لأنها الأعلى أولوية بين مهامك الحالية.',
    },
  },
  reschedule: {
    cardHeading: 'اقتراح إعادة جدولة المهام المتأخرة',
    examsOnlyHeading: 'تنبيه: امتحان متأخر يحتاج قرارك',
    quickSubtitle:
      'تأخير بسيط يمكن ترتيبه بخطوة واحدة — لن يُحفظ أي تعديل إلا بعد موافقتك، ولن يزيد عدّاد التأجيل.',
    fullSubtitle:
      'لا داعي للقلق — أعدّ التطبيق خطة مقترحة هادئة لتوزيع المهام المتأخرة دون إلغاء خطتك ودون زيادة عدّاد التأجيل.',
    examsOnlySubtitle:
      'الامتحانات المتأخرة لا تُنقل تلقائيًا؛ يمكنك إتمام الامتحان أو تعديل تاريخه يدويًا من القائمة.',
    modeLabels: {
      quick: 'موافقة سريعة',
      full: 'مراجعة كاملة',
      examsOnly: 'تنبيه امتحان متأخر',
    },
    counts: {
      tasks: (count: number) =>
        count === 1
          ? 'مهمة واحدة'
          : count === 2
            ? 'مهمتان'
            : count <= 10
              ? `${count} مهام`
              : `${count} مهمة`,
      overdueTasks: (count: number) =>
        count === 1
          ? 'مهمة واحدة متأخرة'
          : count === 2
            ? 'مهمتان متأخرتان'
            : count <= 10
              ? `${count} مهام متأخرة`
              : `${count} مهمة متأخرة`,
      overdueExams: (count: number) =>
        count === 1
          ? 'امتحان واحد متأخر'
          : count === 2
            ? 'امتحانان متأخران'
            : count <= 10
              ? `${count} امتحانات متأخرة`
              : `${count} امتحانًا متأخرًا`,
      days: (count: number) =>
        count === 1
          ? 'يوم واحد'
          : count === 2
            ? 'يومان'
            : count <= 10
              ? `${count} أيام`
              : `${count} يومًا`,
      minutes: (count: number) => `${count} دقيقة`,
    },
    quickSummaryLine: (
      taskTitle: string,
      fromLabel: string,
      toLabel: string,
    ) => `نقل «${taskTitle}» من ${fromLabel} إلى ${toLabel}.`,
    explanationHeading: 'توضيح الخطة المقترحة',
    explanationLabels: {
      problem: 'المشكلة',
      proposedChange: 'التعديل المقترح',
      reason: 'السبب',
      affectedTasks: 'المهام المتأثرة',
      weeklyImpact: 'أثر التعديل على الأسبوع',
    },
    explanation: {
      problemMovableOnly: (overdueTasksPhrase: string) =>
        `توجد ${overdueTasksPhrase} عن موعدها الأصلي قبل اليوم.`,
      problemWithExams: (
        overdueTasksPhrase: string,
        overdueExamsPhrase: string,
      ) =>
        `توجد ${overdueTasksPhrase} عن موعدها، بالإضافة إلى ${overdueExamsPhrase} (لا يُنقل الامتحان تلقائيًا).`,
      problemExamsOnly: (overdueExamsPhrase: string) =>
        `يوجد ${overdueExamsPhrase} مرّ موعده دون إتمام.`,
      proposedChange: (tasksPhrase: string, daySummaries: string) =>
        `توزيع ${tasksPhrase} كالتالي: ${daySummaries}.`,
      proposedChangeDayItem: (dayLabel: string, count: number) =>
        `${dayLabel} (${count === 1 ? 'مهمة واحدة' : count === 2 ? 'مهمتان' : count <= 10 ? `${count} مهام` : `${count} مهمة`})`,
      proposedChangeExamsOnly:
        'لا توجد مهام عادية لنقلها؛ تبقى مواعيد الامتحانات المتأخرة كما هي لتعدلها أو تتمها يدويًا.',
      reason: (options: {
        dailyTargetMinutes: number;
        usedDefaultDailyTarget: boolean;
        sameSubjectCap: number;
        hasUrgentExamConflict: boolean;
        avoidedExamDaysCount: number;
        relaxedSameSubjectCap: boolean;
      }) => {
        const targetPart = options.usedDefaultDailyTarget
          ? `بناءً على الأولويات والسعة اليومية الافتراضية (${options.dailyTargetMinutes} دقيقة دون خصم مدة الحصص المتكررة)`
          : `بناءً على الأولويات وهدفك اليومي (${options.dailyTargetMinutes} دقيقة دون خصم مدة الحصص المتكررة)`;
        const capWord =
          options.sameSubjectCap === 2
            ? 'مهمتين'
            : `${options.sameSubjectCap} مهمة`;
        const capPart = options.relaxedSameSubjectCap
          ? `، مع استهداف حد أقصى ${capWord} يوميًا من نفس المادة (وتجاوزه مؤقتًا عند عدم توفر يوم فارغ آخر)`
          : `، وبحد أقصى ${capWord} منقولتين يوميًا من نفس المادة`;
        const examPart =
          options.avoidedExamDaysCount > 0
            ? '، وتجنّب وضع مهام من مواد أخرى في يوم امتحان قريب (خلال 3 أيام أو أقل)'
            : options.hasUrgentExamConflict
              ? '، مع مراعاة وجود امتحان قريب خلال 3 أيام أو أقل'
              : '';
        return `${targetPart}${capPart}${examPart}. لن يزيد عدّاد التأجيل عند الموافقة.`;
      },
      affectedTasksList: (titles: string) => titles,
      affectedTasksWithExams: (taskTitles: string, examTitles: string) =>
        `${taskTitles} · (امتحانات متأخرة لم تُنقل: ${examTitles})`,
      weeklyImpactWithinWeek: (weekEndLabel: string) =>
        `تستوعب بقية الأسبوع الحالي (حتى ${weekEndLabel}) جميع المهام المنقولة دون ترحيل للأسبوع القادم.`,
      weeklyImpactOverflows: (
        nextWeekTasksPhrase: string,
        firstNextWeekLabel: string,
      ) =>
        `تم ترحيل ${nextWeekTasksPhrase} إلى الأسبوع القادم (بدءًا من ${firstNextWeekLabel}) لعدم توفر سعة كافية في بقية الأسبوع الحالي.`,
      weeklyImpactExceedsCapacitySuffix:
        ' تنبيه: توجد مهمة واحدة على الأقل تتجاوز السعة اليومية المتاحة فوضعناها في أقل يوم ازدحامًا حتى لا تضيع أي مهمة.',
      weeklyImpactExamsOnly:
        'لا يتغير توزيع بقية الأسبوع الحالي ما لم تعدّل تاريخ الامتحان المتأخر يدويًا.',
    },
    movesListHeading: 'المهام المقترح نقلها',
    moveArrowAria: 'إلى',
    moveFromLabel: 'من:',
    moveToLabel: 'إلى:',
    badges: {
      nextWeek: 'الأسبوع القادم',
      clearedTime: (oldTime: string) => `ستُزال الساعة القديمة (${oldTime}) ليصبح الموعد يومًا كاملًا`,
      exceedsCapacity: 'يتجاوز السعة اليومية (وُضع في أخف يوم حتى لا يضيع)',
      relaxedSubjectCap: 'تجاوز حد نفس المادة لضيق السعة المتاحة',
      defaultDuration: (minutes: number) => `تقدير افتراضي: ${minutes} دقيقة`,
      estimatedDuration: (minutes: number) => `${minutes} دقيقة`,
      deferUnchangedNote: 'الموافقة لا تزيد عدّاد التأجيل ولا تسجل تقصيرًا.',
    },
    overdueExams: {
      heading: 'امتحانات متأخرة (لا تُنقل تلقائيًا)',
      description:
        'لا يقوم التطبيق بنقل موعد أي امتحان متأخر تلقائيًا. يمكنك إتمامه أو تعديل تاريخه يدويًا من قائمة المهام أدناه.',
      dueDateLabel: (arabicDate: string, isoDate: string) =>
        `كان موعده: ${arabicDate} (${isoDate})`,
    },
    buttons: {
      approveQuick: 'موافقة',
      approveFull: 'موافقة وتطبيق الخطة',
      reject: 'رفض',
      dismissForToday: 'إغلاق لليوم',
      showDetails: 'عرض التفاصيل الكاملة',
      hideDetails: 'إخفاء التفاصيل',
      undo: 'تراجع عن إعادة الجدولة',
      reopen: 'عرض اقتراح إعادة الجدولة',
      applying: 'جارٍ التطبيق...',
      undoing: 'جارٍ التراجع...',
    },
    undoBanner: {
      heading: (count: number) =>
        `تم تطبيق إعادة الجدولة على ${count === 1 ? 'مهمة واحدة' : count === 2 ? 'مهمتين' : count <= 10 ? `${count} مهام` : `${count} مهمة`}.`,
      sessionOnlyNote:
        'ملاحظة: زر «تراجع عن إعادة الجدولة» متاح خلال هذه الجلسة فقط (قبل تحديث الصفحة أو إغلاقها)، ويعيد المواعيد والأوقات الأصلية دون تغيير عدّاد التأجيل.',
      skippedNote: (skippedCount: number) =>
        `تم تخطي ${skippedCount === 1 ? 'عنصر واحد' : `${skippedCount} عناصر`} لكونه امتحانًا أو مكتملًا أو محذوفًا.`,
    },
    notices: {
      applied: (count: number) =>
        `تمت إعادة جدولة ${count === 1 ? 'مهمة واحدة' : count === 2 ? 'مهمتين' : count <= 10 ? `${count} مهام` : `${count} مهمة`} بنجاح دون زيادة عدّاد التأجيل.`,
      appliedNone:
        'لم يتغيّر أي موعد لأن المهام المعنية قد أُنجزت أو حُذفت أو كانت امتحانات.',
      undone: (count: number) =>
        `تم التراجع وإعادة ${count === 1 ? 'مهمة واحدة' : count === 2 ? 'مهمتين' : count <= 10 ? `${count} مهام` : `${count} مهمة`} إلى موعدها الأصلي.`,
      undoneWithSkipped: (restored: number, skipped: number) =>
        `تمت إعادة ${restored === 1 ? 'مهمة واحدة' : restored === 2 ? 'مهمتين' : restored <= 10 ? `${restored} مهام` : `${restored} مهمة`} إلى موعدها الأصلي، وتخطي ${skipped === 1 ? 'مهمة واحدة' : `${skipped} مهام`} لأنها أُنجزت أو حُذفت.`,
      undoneNone:
        'لم تتبقَ مهام لإعادتها لأنها أُنجزت أو حُذفت بالفعل.',
      rejected:
        'تم رفض الاقتراح وإبقاء مواعيدك كما هي دون أي تقصير أو تغيير في عدّاد التأجيل. سنعرضه مجددًا غدًا إذا بقيت مهام متأخرة.',
      dismissed:
        'تم إغلاق اقتراح إعادة الجدولة لبقية اليوم دون تغيير أي مهمة. يمكنك إعادة فتحه في أي وقت من الزر أدناه.',
      dismissedHintLine:
        'تم إغلاق اقتراح إعادة جدولة المهام المتأخرة لبقية اليوم.',
      actionFailed:
        'تعذّر حفظ إجراء إعادة الجدولة في قاعدة البيانات المحلية. حاول مرة أخرى.',
      dismissFailed:
        'تعذّر حفظ حالة الإغلاق لليوم في قاعدة البيانات المحلية. حاول مرة أخرى.',
    },
  },
} as const;
