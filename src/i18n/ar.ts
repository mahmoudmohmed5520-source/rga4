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
} as const;
