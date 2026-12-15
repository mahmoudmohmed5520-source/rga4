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
  },
  nav: {
    mainNavAria: 'التنقل الرئيسي',
    mobileMenuAria: 'قائمة التنقل',
    openMenuAria: 'فتح قائمة التنقل',
    closeMenuAria: 'إغلاق قائمة التنقل',
    quickActionManageTasks: 'إدارة المهام',
    quickActionSubjects: 'المواد والدروس',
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
} as const;
