import type { DevNote, FeatureTestCase } from '../types/dev';

/**
 * Suggest relevant codebase files based on the note's route or component name.
 */
function suggestRelevantFiles(route: string, component?: string): string[] {
  const suggestions = new Set<string>();

  if (component) {
    if (component.includes('Renderer') || component.includes('Question')) {
      suggestions.add('src/components/QuestionRenderer.tsx');
      suggestions.add('src/data/questions.ts');
    }
    if (component.includes('AbTest') || component.includes('AB')) {
      suggestions.add('src/pages/AbTestPage.tsx');
      suggestions.add('src/components/AbTestComparisonCard.tsx');
      suggestions.add('src/data/abTestPairs.ts');
    }
    if (component.includes('Practice') || component.includes('Sheet')) {
      suggestions.add('src/components/PracticeView.tsx');
      suggestions.add('src/components/PracticeConfigView.tsx');
      suggestions.add('src/components/PracticeSessionView.tsx');
      suggestions.add('src/utils/practiceGenerator.ts');
    }
    if (component.includes('Lab') || component.includes('Abacus') || component.includes('BaseN')) {
      suggestions.add('src/pages/ConceptLabPage.tsx');
      suggestions.add('src/components/lab/BaseNExplorerLab.tsx');
      suggestions.add('src/components/lab/VirtualAbacusLab.tsx');
    }
    if (component.includes('Sync') || component.includes('Backup')) {
      suggestions.add('src/components/SyncBackupModal.tsx');
      suggestions.add('src/utils/syncExportImport.ts');
      suggestions.add('src/utils/syncValidation.ts');
    }
    if (component.includes('Avatar') || component.includes('Mascot') || component.includes('Game')) {
      suggestions.add('src/components/AvatarCustomizerModal.tsx');
      suggestions.add('src/components/DidYouKnowModal.tsx');
      suggestions.add('src/components/minigames/MiniGameIntermission.tsx');
    }
    if (component.includes('Timer') || component.includes('useQuestionTimer')) {
      suggestions.add('src/hooks/useQuestionTimer.ts');
      suggestions.add('src/components/Timer.tsx');
      suggestions.add('src/components/ModuleTimeUpBanner.tsx');
    }
    if (component.includes('Dev') || component.includes('Workbench') || component.includes('Widget')) {
      suggestions.add('src/components/dev/DevWidget.tsx');
      suggestions.add('src/views/DevWorkbench.tsx');
      suggestions.add('src/utils/devStorage.ts');
      suggestions.add('src/data/devFeatureTestCases.ts');
    }
    if (component.includes('Agent') || component.includes('TestAgent')) {
      suggestions.add('src/components/dev/tabs/TestAgentTab.tsx');
      suggestions.add('scripts/test-agent.ts');
      suggestions.add('src/utils/devStorage.ts');
    }
  }

  // Route-based fallbacks
  const lowerRoute = (route || '').toLowerCase();
  if (lowerRoute.includes('math')) {
    suggestions.add('src/components/QuestionRenderer.tsx');
    suggestions.add('src/pages/ModuleMath.tsx');
  } else if (lowerRoute.includes('english')) {
    suggestions.add('src/pages/ModuleEnglish.tsx');
    suggestions.add('src/components/QuestionRenderer.tsx');
  } else if (lowerRoute.includes('ab-test') || lowerRoute.includes('abtest')) {
    suggestions.add('src/pages/AbTestPage.tsx');
    suggestions.add('src/components/AbTestComparisonCard.tsx');
  } else if (lowerRoute.includes('practice')) {
    suggestions.add('src/components/PracticeView.tsx');
    suggestions.add('src/utils/practiceGenerator.ts');
  } else if (lowerRoute.includes('lab')) {
    suggestions.add('src/pages/ConceptLabPage.tsx');
  } else if (lowerRoute.includes('dev')) {
    suggestions.add('src/views/DevWorkbench.tsx');
    suggestions.add('src/components/dev/DevWidget.tsx');
  } else if (lowerRoute.includes('dashboard') || lowerRoute === '/' || lowerRoute === '') {
    suggestions.add('src/pages/Dashboard.tsx');
    suggestions.add('src/components/CognitionTrendChart.tsx');
  }

  if (suggestions.size === 0) {
    suggestions.add('src/App.tsx');
  }

  return Array.from(suggestions);
}

/**
 * Generate a reproduction-ready Markdown prompt formatted for Antigravity AI.
 */
export function generateAntigravityPrompt(note: DevNote): string {
  const suggestedFiles = suggestRelevantFiles(note.route, note.component);
  const qMeta = note.questionMetadata;
  const ctx = note.context;

  const categoryEmoji: Record<string, string> = {
    bug: '🐛 [BUG]',
    feature: '✨ [FEATURE]',
    ux: '🎨 [UX/UI]',
    question_content: '📖 [QUESTION CONTENT]',
    performance: '⚡ [PERFORMANCE]',
    general: '📝 [GENERAL NOTE]',
  };

  const priorityEmoji: Record<string, string> = {
    critical: '🔥 Critical',
    high: '🔴 High',
    medium: '🟡 Medium',
    low: '🟢 Low',
  };

  let prompt = `# ${categoryEmoji[note.category] || '📋 [DEV ISSUE]'}: ${note.title}\n\n`;

  prompt += `## 📌 Note Metadata\n`;
  prompt += `- **Note ID:** \`${note.id}\`\n`;
  prompt += `- **Category:** ${note.category}\n`;
  prompt += `- **Priority:** ${priorityEmoji[note.priority] || note.priority}\n`;
  prompt += `- **Status:** \`${note.status}\`\n`;
  prompt += `- **Target Route:** \`${note.route}\`\n`;
  if (note.component) {
    prompt += `- **Target Component:** \`${note.component}\`\n`;
  }
  if (note.domSelector) {
    prompt += `- **DOM Selector:** \`${note.domSelector}\`\n`;
  }
  prompt += `- **Created At:** ${note.createdAt}\n`;
  if (note.updatedAt && note.updatedAt !== note.createdAt) {
    prompt += `- **Updated At:** ${note.updatedAt}\n`;
  }
  prompt += `\n`;

  if (qMeta && (qMeta.questionId || qMeta.questionText || qMeta.topic)) {
    prompt += `## 📚 Question Context\n`;
    if (qMeta.questionId) prompt += `- **Question ID:** \`${qMeta.questionId}\`\n`;
    if (qMeta.subject) prompt += `- **Subject:** ${qMeta.subject}\n`;
    if (qMeta.topic) prompt += `- **Topic:** ${qMeta.topic}\n`;
    if (qMeta.level !== undefined) prompt += `- **Level:** ${qMeta.level}\n`;
    if (qMeta.questionText) prompt += `- **Question Text:** "${qMeta.questionText}"\n`;
    if (qMeta.correctAnswer) {
      const formattedAns = Array.isArray(qMeta.correctAnswer)
        ? qMeta.correctAnswer.join(', ')
        : qMeta.correctAnswer;
      prompt += `- **Expected / Correct Answer:** \`${formattedAns}\`\n`;
    }
    prompt += `\n`;
  }

  if (ctx && (ctx.studentName || ctx.userAgent || ctx.viewport || ctx.activeSessionId)) {
    prompt += `## 💻 Client Context\n`;
    if (ctx.studentName) prompt += `- **Active Student:** ${ctx.studentName}\n`;
    if (ctx.activeSessionId) prompt += `- **Active Session ID:** \`${ctx.activeSessionId}\`\n`;
    if (ctx.viewport) prompt += `- **Viewport Dimensions:** ${ctx.viewport.width}x${ctx.viewport.height}px\n`;
    if (ctx.userAgent) prompt += `- **User Agent:** \`${ctx.userAgent}\`\n`;
    prompt += `\n`;
  }

  prompt += `## 📝 Description & Observed Behavior\n`;
  prompt += `${note.description || '_No detailed description provided._'}\n\n`;

  if (note.snapshotDataUrl) {
    const isBase64 = note.snapshotDataUrl.startsWith('data:image/');
    prompt += `## 🖼️ Visual Snapshot\n`;
    if (isBase64) {
      prompt += `_Visual snapshot attached (${Math.round(note.snapshotDataUrl.length / 1024)} KB image payload)._\n`;
      prompt += `<img src="${note.snapshotDataUrl.slice(0, 80)}...[truncated data url]" alt="Issue Snapshot" width="400" />\n\n`;
    } else {
      prompt += `_Snapshot URL / Reference:_ ${note.snapshotDataUrl}\n\n`;
    }
  }

  prompt += `## 🔍 Suggested Investigation Files\n`;
  for (const file of suggestedFiles) {
    prompt += `- \`${file}\`\n`;
  }
  prompt += `\n`;

  prompt += `## 🛠️ Instructions for Antigravity AI\n`;
  prompt += `1. **Investigate**: Inspect the suggested files above and identify the root cause of the issue.\n`;
  prompt += `2. **Implement Minimal Fix**: Apply the cleanest, minimal modification resolving the issue while adhering to all project conventions.\n`;
  prompt += `3. **Verify Zero Regressions**: Run the following validation commands:\n`;
  prompt += `   \`\`\`bash\n`;
  prompt += `   npm run test\n`;
  prompt += `   npm run lint\n`;
  prompt += `   npm run build\n`;
  prompt += `   \`\`\`\n`;

  return prompt;
}

/**
 * Generate a structured failure report for Antigravity when feature acceptance criteria fail.
 */
export function generateFeatureFailurePrompt(
  testCase: FeatureTestCase,
  failedCriteria: string[],
  additionalNotes?: string
): string {
  let prompt = `# ❌ [FEATURE TEST FAILURE] ${testCase.id}: ${testCase.title}\n\n`;

  prompt += `## 📌 Test Case Overview\n`;
  prompt += `- **ID:** \`${testCase.id}\`\n`;
  prompt += `- **Category:** \`${testCase.category}\`\n`;
  prompt += `- **Target Route:** \`${testCase.targetRoute}\`\n`;
  prompt += `- **Target Component:** \`${testCase.targetComponent}\`\n`;
  prompt += `- **Version / Date:** ${testCase.version} (${testCase.date})\n`;
  prompt += `- **Description:** ${testCase.description}\n\n`;

  prompt += `## 🚨 Failed Acceptance Criteria\n`;
  if (failedCriteria.length === 0) {
    prompt += `- _No specific criteria marked as failed (general failure)._\n\n`;
  } else {
    for (const fail of failedCriteria) {
      prompt += `- [x] **FAILED:** ${fail}\n`;
    }
    prompt += `\n`;
  }

  prompt += `## 📋 Interactive Reproduction Steps\n`;
  for (const step of testCase.interactiveSteps) {
    prompt += `${step.stepNumber}. **Action:** ${step.instruction}\n`;
    prompt += `   *Expected Observation:* ${step.expectedObservation}\n`;
  }
  prompt += `\n`;

  if (testCase.statePreset && Object.keys(testCase.statePreset).length > 0) {
    prompt += `## ⚙️ Initial State Preset\n`;
    prompt += `\`\`\`json\n${JSON.stringify(testCase.statePreset, null, 2)}\n\`\`\`\n\n`;
  }

  if (additionalNotes && additionalNotes.trim()) {
    prompt += `## 📝 Tester Observations\n`;
    prompt += `${additionalNotes.trim()}\n\n`;
  }

  prompt += `## 🛠️ Instructions for Antigravity AI\n`;
  prompt += `1. Navigate to route \`${testCase.targetRoute}\` and examine component \`${testCase.targetComponent}\`.\n`;
  prompt += `2. Address the failed acceptance criteria highlighted above.\n`;
  prompt += `3. Verify that all interactive steps pass and run:\n`;
  prompt += `   \`\`\`bash\n`;
  prompt += `   npm run test\n`;
  prompt += `   npm run lint\n`;
  prompt += `   \`\`\`\n`;

  return prompt;
}

/**
 * Generate a comprehensive Markdown QA and Dev report from notes and feature test cases.
 */
export function generateBatchMarkdownReport(
  notes: DevNote[],
  testCases?: FeatureTestCase[]
): string {
  const timestamp = new Date().toISOString();
  let report = `# 📊 Nachhilfe Test Dashboard — Developer & QA Report\n`;
  report += `*Generated:* ${timestamp}\n\n`;

  // Summary Metrics
  const totalNotes = notes.length;
  const openNotes = notes.filter((n) => n.status === 'open').length;
  const inProgressNotes = notes.filter((n) => n.status === 'in_progress').length;
  const resolvedNotes = notes.filter((n) => n.status === 'resolved').length;
  const archivedNotes = notes.filter((n) => n.status === 'archived').length;

  const bugsCount = notes.filter((n) => n.category === 'bug').length;
  const featuresCount = notes.filter((n) => n.category === 'feature').length;
  const uxCount = notes.filter((n) => n.category === 'ux').length;
  const contentCount = notes.filter((n) => n.category === 'question_content').length;
  const perfCount = notes.filter((n) => n.category === 'performance').length;
  const generalCount = notes.filter((n) => n.category === 'general').length;

  report += `## 📈 Issues & Notes Summary\n`;
  report += `| Metric | Count |\n`;
  report += `| --- | --- |\n`;
  report += `| **Total Logged Notes** | ${totalNotes} |\n`;
  report += `| 🔴 Open | ${openNotes} |\n`;
  report += `| 🟡 In Progress | ${inProgressNotes} |\n`;
  report += `| 🟢 Resolved | ${resolvedNotes} |\n`;
  report += `| ⚪ Archived | ${archivedNotes} |\n`;
  report += `| 🐛 Bugs | ${bugsCount} |\n`;
  report += `| ✨ Features | ${featuresCount} |\n`;
  report += `| 🎨 UX / UI | ${uxCount} |\n`;
  report += `| 📖 Question Content | ${contentCount} |\n`;
  report += `| ⚡ Performance | ${perfCount} |\n`;
  report += `| 📝 General | ${generalCount} |\n\n`;

  // Feature Test Cases Matrix
  if (testCases && testCases.length > 0) {
    const totalTests = testCases.length;
    const passedTests = testCases.filter((t) => t.status === 'passed').length;
    const failedTests = testCases.filter((t) => t.status === 'failed').length;
    const revisionTests = testCases.filter((t) => t.status === 'needs_revision').length;
    const untestedTests = testCases.filter((t) => t.status === 'untested').length;

    report += `## 🧪 Feature Verification Matrix\n`;
    report += `**Total Test Scenarios:** ${totalTests} | **Passed:** ${passedTests} | **Failed:** ${failedTests} | **Needs Revision:** ${revisionTests} | **Untested:** ${untestedTests}\n\n`;

    report += `| ID | Title | Category | Route | Status |\n`;
    report += `| --- | --- | --- | --- | --- |\n`;
    for (const tc of testCases) {
      const statusBadge =
        tc.status === 'passed'
          ? '🟢 Passed'
          : tc.status === 'failed'
          ? '🔴 Failed'
          : tc.status === 'needs_revision'
          ? '🟡 Needs Revision'
          : '⚪ Untested';
      report += `| \`${tc.id}\` | ${tc.title} | \`${tc.category}\` | \`${tc.targetRoute}\` | ${statusBadge} |\n`;
    }
    report += `\n`;
  }

  // Detailed Notes List
  report += `## 📋 Logged Notes Detail\n`;
  if (notes.length === 0) {
    report += `_No developer notes logged._\n\n`;
  } else {
    for (const note of notes) {
      report += `### [${note.category.toUpperCase()}] ${note.title} (\`${note.id}\`)\n`;
      report += `- **Priority:** ${note.priority} | **Status:** ${note.status} | **Route:** \`${note.route}\`\n`;
      if (note.component) {
        report += `- **Component:** \`${note.component}\`\n`;
      }
      report += `- **Description:** ${note.description}\n`;
      report += `\n`;
    }
  }

  return report;
}
