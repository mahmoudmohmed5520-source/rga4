import {describe, expect, it} from 'vitest';
import {PHASE1_SECTIONS} from '@/src/domain/navigation';
import {AR_STRINGS} from './ar';

function assertAllStringsNonEmpty(node: unknown, path: string): number {
  if (typeof node === 'string') {
    expect(node.trim().length, `المفتاح الفارغ: ${path}`).toBeGreaterThan(0);
    return 1;
  }

  if (typeof node === 'function') {
    return 1;
  }

  if (node !== null && typeof node === 'object') {
    const entries = Object.entries(node);
    expect(entries.length, `كائن فارغ عند المسار: ${path}`).toBeGreaterThan(0);
    let count = 0;
    for (const [key, value] of entries) {
      count += assertAllStringsNonEmpty(value, `${path}.${key}`);
    }
    return count;
  }

  throw new Error(`نوع قيمة غير متوقع عند المسار ${path}: ${typeof node}`);
}

describe('قاموس النصوص العربي المركزي (AR_STRINGS)', () => {
  it('يوفر اسم التطبيق الرسمي الموحد وكافة أقسام المرحلة الأولى الستة', () => {
    expect(AR_STRINGS.app.name).toBe('RGA3 — راجع');
    expect(PHASE1_SECTIONS).toHaveLength(6);

    for (const section of PHASE1_SECTIONS) {
      expect(section.label.trim().length).toBeGreaterThan(0);
      expect(section.description.trim().length).toBeGreaterThan(0);
      expect(section.plannedTaskLabel.trim().length).toBeGreaterThan(0);
    }
  });

  it('يتحقق بشكل متكرر أن جميع مفاتيح القاموس ودوال التنسيق غير فارغة', () => {
    const totalCheckedKeys = assertAllStringsNonEmpty(AR_STRINGS, 'AR_STRINGS');
    expect(totalCheckedKeys).toBeGreaterThan(70);

    expect(
      AR_STRINGS.settings.dbConnected('rga3_database', 1).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.settings.weekStartDayFormatted('السبت', 6).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.storage.formatBytes(12, 'كيلوبايت').trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.curriculum.subjectStatsLine(2, 5, 1).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.curriculum.subjectDeleteWarning('الفيزياء', 2, 5).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.curriculum.unitDeleteWarning('الفصل الأول', 3).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.curriculum.lessonDeleteWarning('قانون أوم').trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.curriculum.selectedSubjectHeader('الفيزياء').trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.curriculum.subjectProgressPercent(75).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.weeklySchedule
        .settingsBannerLabel('Africa/Cairo', 'السبت')
        .trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.weeklySchedule
        .recurringDeleteWarning('فيزياء')
        .trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.weeklySchedule
        .weekRangeSummary('2026-12-12', '2026-12-18')
        .trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.weeklySchedule
        .modifyOccurrenceTitle('فيزياء', '2026-12-15')
        .trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.weeklySchedule
        .oneOffAddedWithDate('مراجعة', 'الخميس 17 ديسمبر 2026', '2026-12-17', false)
        .trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.weeklySchedule
        .oneOffAddedWithDate('مراجعة', 'الخميس 17 ديسمبر 2026', '2026-12-17', true)
        .trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.weeklySchedule
        .occurrenceModifiedWithDate('الأحد 13 ديسمبر 2026', '2026-12-13', false)
        .trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.weeklySchedule
        .occurrenceModifiedWithDate('الأحد 20 ديسمبر 2026', '2026-12-20', true)
        .trim().length,
    ).toBeGreaterThan(0);
    expect(AR_STRINGS.settings.themeDarkOption.trim().length).toBeGreaterThan(0);
    expect(AR_STRINGS.settings.themeLightOption.trim().length).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.settingsBannerLabel('Africa/Cairo').trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.filters.showingCount(3, 3).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.filters.showingCount(1, 3).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.list.estimatedMinutesLabel(45).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.list.actualMinutesLabel(40).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.list.lessonStatusAria('قانون أوم').trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.list.deleteWarning('حل تدريبات').trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.list.latestLogHint(30).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.list
        .latestLogHint(30, 'تم حل التدريبات')
        .trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.followUp.heading('حل تدريبات').trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.followUp.actualMinutesHint().trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.followUp.actualMinutesHint(45).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.followUp
        .currentLessonStatusHint('قانون أوم', 'لم يبدأ')
        .trim().length,
    ).toBeGreaterThan(0);
    expect(AR_STRINGS.tasks.logs.countLabel(2).trim().length).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.logs.minutesBadge(42).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.logs
        .lessonStatusBadge('تم حل التدريبات')
        .trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.logs.answerYes('الفهم').trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.logs.answerNo('الفهم').trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.notices
        .created('مهمة', 'مراجعة', 'الأربعاء 16 ديسمبر 2026', '2026-12-16', false)
        .trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.notices
        .created('واجب', 'مسائل', 'الأربعاء 16 ديسمبر 2026', '2026-12-16', true)
        .trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.notices
        .updated('مراجعة', 'الأربعاء 16 ديسمبر 2026', '2026-12-16', false)
        .trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.notices
        .updated('مراجعة', 'الأربعاء 16 ديسمبر 2026', '2026-12-16', true)
        .trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.notices
        .completed('مراجعة', 30, {kind: 'unlinked'}, false)
        .trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.notices
        .completed('مراجعة', 30, {kind: 'deleted'}, false)
        .trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.notices
        .completed(
          'مراجعة',
          30,
          {kind: 'updated', lessonTitle: 'قانون أوم', status: 'تم حل التدريبات'},
          true,
        )
        .trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.notices.deferred('مراجعة', false).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.notices.deferred('مراجعة', true).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.notices.reopened('مراجعة', false).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.notices.reopened('مراجعة', true).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.notices.deleted('مراجعة').trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.notices
        .lessonStatusUpdated('قانون أوم', 'تمت المذاكرة والفهم')
        .trim().length,
    ).toBeGreaterThan(0);

    // نصوص ودوال المهمة 8أ (الأولويات وعدّاد التأجيل)
    expect(AR_STRINGS.tasks.list.deferCountLabel(1)).toBe('تأجلت مرة');
    expect(AR_STRINGS.tasks.list.deferCountLabel(2)).toBe('تأجلت مرتين');
    expect(AR_STRINGS.tasks.list.deferCountLabel(3)).toContain('3');

    const planningFormatters = [
      AR_STRINGS.planning.scoreBadge(49, 100),
      AR_STRINGS.planning.swapNotice('واجب العربي'),
      AR_STRINGS.planning.prerequisiteBlockedNote('التيار الكهربي'),
      AR_STRINGS.planning.backlogSummaryDetail(1, 0),
      AR_STRINGS.planning.backlogSummaryDetail(2, 1),
      AR_STRINGS.planning.backlogSummaryDetail(3, 2),
      AR_STRINGS.planning.reasons.urgentExamOverdue('الفيزياء'),
      AR_STRINGS.planning.reasons.urgentExamToday('الفيزياء'),
      AR_STRINGS.planning.reasons.urgentExamTomorrow('الفيزياء'),
      AR_STRINGS.planning.reasons.urgentExamInTwoDays('الفيزياء'),
      AR_STRINGS.planning.reasons.urgentExamInThreeDays('الفيزياء'),
      AR_STRINGS.planning.reasons.upcomingExamDays('التاريخ', 1),
      AR_STRINGS.planning.reasons.upcomingExamDays('التاريخ', 2),
      AR_STRINGS.planning.reasons.upcomingExamDays('التاريخ', 6),
      AR_STRINGS.planning.reasons.prerequisitePromoted('الدوائر المغلقة'),
      AR_STRINGS.planning.reasons.overdueWithHighBacklog(3),
      AR_STRINGS.planning.reasons.deferredThreeOrMore(3),
      AR_STRINGS.planning.reasons.subjectNotStarted('الكيمياء'),
      AR_STRINGS.planning.remainingTimeLabel(null),
      AR_STRINGS.planning.remainingTimeLabel(-1),
      AR_STRINGS.planning.remainingTimeLabel(-2),
      AR_STRINGS.planning.remainingTimeLabel(-5),
      AR_STRINGS.planning.remainingTimeLabel(-12),
      AR_STRINGS.planning.remainingTimeLabel(0),
      AR_STRINGS.planning.remainingTimeLabel(1),
      AR_STRINGS.planning.remainingTimeLabel(2),
      AR_STRINGS.planning.remainingTimeLabel(3),
      AR_STRINGS.planning.remainingTimeLabel(14),
      AR_STRINGS.planning.swapWarnings.exam(
        'امتحان الفيزياء',
        AR_STRINGS.planning.swapWarnings.timingPhrase(3),
      ),
      AR_STRINGS.planning.swapWarnings.taskWithDate(
        'واجب العربي',
        AR_STRINGS.planning.swapWarnings.timingPhrase(-2),
        17,
      ),
      AR_STRINGS.planning.swapWarnings.taskWithoutDate('مهمة مفتوحة', 15),
    ];
    for (const text of planningFormatters) {
      expect(text.trim().length).toBeGreaterThan(0);
    }
    expect(AR_STRINGS.planning.remainingTimeLabel(3)).toBe('باقي 3 أيام');
    expect(AR_STRINGS.planning.remainingTimeLabel(-2)).toBe('متأخر يومين');
    expect(AR_STRINGS.planning.remainingTimeLabel(null)).toBe('بلا موعد');
    expect(AR_STRINGS.planning.backlogSummaryDetail(0, 0)).toBe('');

    expect(
      AR_STRINGS.tasks.notices.createdUndated('مهمة', 'تلخيص', false).trim()
        .length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.notices.createdUndated('واجب', 'حل مسائل', true).trim()
        .length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.notices.updatedUndated('تلخيص', false).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.tasks.notices.updatedUndated('تلخيص', true).trim().length,
    ).toBeGreaterThan(0);

    // نصوص ودوال المهمة 8ب (إعادة الجدولة والتراجع)
    const rescheduleFormatters = [
      AR_STRINGS.reschedule.counts.tasks(1),
      AR_STRINGS.reschedule.counts.tasks(2),
      AR_STRINGS.reschedule.counts.tasks(5),
      AR_STRINGS.reschedule.counts.tasks(12),
      AR_STRINGS.reschedule.counts.overdueTasks(1),
      AR_STRINGS.reschedule.counts.overdueTasks(2),
      AR_STRINGS.reschedule.counts.overdueTasks(3),
      AR_STRINGS.reschedule.counts.overdueTasks(11),
      AR_STRINGS.reschedule.counts.overdueExams(1),
      AR_STRINGS.reschedule.counts.overdueExams(2),
      AR_STRINGS.reschedule.counts.overdueExams(4),
      AR_STRINGS.reschedule.counts.overdueExams(12),
      AR_STRINGS.reschedule.counts.days(1),
      AR_STRINGS.reschedule.counts.days(2),
      AR_STRINGS.reschedule.counts.days(5),
      AR_STRINGS.reschedule.counts.days(14),
      AR_STRINGS.reschedule.counts.minutes(30),
      AR_STRINGS.reschedule.quickSummaryLine('واجب الفيزياء', 'الاثنين 14 ديسمبر', 'اليوم'),
      AR_STRINGS.reschedule.explanation.problemMovableOnly('مهمة واحدة متأخرة'),
      AR_STRINGS.reschedule.explanation.problemWithExams('مهمتان متأخرتان', 'امتحان واحد متأخر'),
      AR_STRINGS.reschedule.explanation.problemExamsOnly('امتحان واحد متأخر'),
      AR_STRINGS.reschedule.explanation.proposedChange('مهمتان', 'اليوم (مهمتان)'),
      AR_STRINGS.reschedule.explanation.proposedChangeDayItem('اليوم', 2),
      AR_STRINGS.reschedule.explanation.reason({
        dailyTargetMinutes: 120,
        usedDefaultDailyTarget: true,
        sameSubjectCap: 2,
        hasUrgentExamConflict: true,
        avoidedExamDaysCount: 1,
        relaxedSameSubjectCap: false,
      }),
      AR_STRINGS.reschedule.explanation.reason({
        dailyTargetMinutes: 90,
        usedDefaultDailyTarget: false,
        sameSubjectCap: 2,
        hasUrgentExamConflict: false,
        avoidedExamDaysCount: 0,
        relaxedSameSubjectCap: true,
      }),
      AR_STRINGS.reschedule.explanation.affectedTasksList('«مهمة 1»'),
      AR_STRINGS.reschedule.explanation.affectedTasksWithExams('«مهمة 1»', '«امتحان»'),
      AR_STRINGS.reschedule.explanation.weeklyImpactWithinWeek('الجمعة 18 ديسمبر'),
      AR_STRINGS.reschedule.explanation.weeklyImpactOverflows('مهمة واحدة', 'السبت 19 ديسمبر'),
      AR_STRINGS.reschedule.badges.clearedTime('16:30'),
      AR_STRINGS.reschedule.badges.defaultDuration(30),
      AR_STRINGS.reschedule.badges.estimatedDuration(45),
      AR_STRINGS.reschedule.overdueExams.dueDateLabel('الأحد 13 ديسمبر 2026', '2026-12-13'),
      AR_STRINGS.reschedule.undoBanner.heading(1),
      AR_STRINGS.reschedule.undoBanner.heading(2),
      AR_STRINGS.reschedule.undoBanner.heading(3),
      AR_STRINGS.reschedule.undoBanner.skippedNote(1),
      AR_STRINGS.reschedule.undoBanner.skippedNote(2),
      AR_STRINGS.reschedule.notices.applied(1),
      AR_STRINGS.reschedule.notices.applied(3),
      AR_STRINGS.reschedule.notices.undone(1),
      AR_STRINGS.reschedule.notices.undone(2),
      AR_STRINGS.reschedule.notices.undoneWithSkipped(2, 1),
    ];
    for (const text of rescheduleFormatters) {
      expect(text.trim().length).toBeGreaterThan(0);
    }
  });
});
