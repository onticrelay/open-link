export const locales = ['en', 'zh-CN'] as const;
export type Locale = (typeof locales)[number];

const messages = {
  en: {
    'menu.start': 'START', 'menu.continue': 'CONTINUE', 'menu.settings': 'SETTINGS', 'menu.exit': 'EXIT', 'menu.mainMenu': 'MAIN MENU', 'menu.copyright': '© 2026 Monadocore. All rights reserved.',
    'settings.title': 'SETTINGS', 'settings.music': 'Music', 'settings.sound': 'Sound', 'settings.language': 'Language', 'settings.restoreDefaults': 'RESTORE DEFAULTS', 'settings.restore': 'RESTORE', 'settings.back': 'BACK', 'settings.english': 'English', 'settings.chinese': 'Simplified Chinese',
    'pause.title': 'PAUSED', 'pause.resume': 'RESUME', 'pause.mainMenu': 'MAIN MENU',
    'toolbar.pause': 'Pause', 'toolbar.shuffle': 'Shuffle', 'toolbar.hint': 'Hint', 'toolbar.actions': 'Game actions',
    'hud.stage': 'Stage {stage}', 'hud.time': 'Time', 'hud.score': 'Score', 'hud.best': 'Best', 'hud.cozyPuzzle': 'Cozy Puzzle',
    'loading.todayTheme': "TODAY'S THEME", 'loading.loading': 'Loading…',
    'result.paused': 'GAME PAUSED', 'result.timerStopped': 'Timer stopped', 'result.stageCleared': 'STAGE CLEARED', 'result.stageComplete': 'Stage {stage} Complete!', 'result.victory': 'VICTORY!', 'result.scoreTime': 'Score {score} · Remaining {seconds}s', 'result.timesUp': "TIME'S UP!", 'result.tryAgain': 'Try Again?', 'result.score': 'Score {score}', 'result.retry': 'RETRY', 'result.nextStage': 'NEXT STAGE', 'result.newBest': 'NEW BEST', 'result.stars': '{count} stars', 'result.dailyReward': 'First clear today: Hint +1, Shuffle +1',
    'rating.perfect': 'Perfect!', 'rating.excellent': 'Excellent!', 'rating.great': 'Great!',
    'board.label': 'Open-Link game board', 'board.tile': '{tile}, row {row}, column {column}',
    'theme.food-dessert': 'Food & Dessert', 'theme.japanese-food': 'Japanese Food', 'theme.coffee-shop': 'Coffee Shop', 'theme.forest': 'Forest', 'theme.ocean': 'Ocean', 'theme.cozy-home': 'Cozy Home', 'theme.space': 'Space', 'theme.art-studio': 'Art Studio',
  },
  'zh-CN': {
    'menu.start': '开始游戏', 'menu.continue': '继续游戏', 'menu.settings': '设置', 'menu.exit': '退出', 'menu.mainMenu': '返回主菜单', 'menu.copyright': '© 2026 Monadocore. 保留所有权利。',
    'settings.title': '设置', 'settings.music': '音乐', 'settings.sound': '音效', 'settings.language': '语言', 'settings.restoreDefaults': '恢复默认设置', 'settings.restore': '恢复', 'settings.back': '返回', 'settings.english': 'English', 'settings.chinese': '简体中文',
    'pause.title': '暂停', 'pause.resume': '继续游戏', 'pause.mainMenu': '返回主菜单',
    'toolbar.pause': '暂停', 'toolbar.shuffle': '洗牌', 'toolbar.hint': '提示', 'toolbar.actions': '游戏操作',
    'hud.stage': '第 {stage} 关', 'hud.time': '时间', 'hud.score': '本局分数', 'hud.best': '最高分', 'hud.cozyPuzzle': '休闲连连看',
    'loading.todayTheme': '本局主题', 'loading.loading': '加载中…',
    'result.paused': '游戏暂停', 'result.timerStopped': '计时已停止', 'result.stageCleared': '关卡完成', 'result.stageComplete': '第 {stage} 关完成！', 'result.victory': '胜利！', 'result.scoreTime': '本局分数 {score} · 剩余 {seconds} 秒', 'result.timesUp': '时间到！', 'result.tryAgain': '再试一次？', 'result.score': '本局分数 {score}', 'result.retry': '重试', 'result.nextStage': '下一关', 'result.newBest': '新纪录', 'result.stars': '获得 {count} 颗星', 'result.dailyReward': '今日首次通关：提示 +1、洗牌 +1',
    'rating.perfect': '完美！', 'rating.excellent': '出色！', 'rating.great': '不错！',
    'board.label': 'Open-Link 游戏棋盘', 'board.tile': '{tile}，第 {row} 行，第 {column} 列',
    'theme.food-dessert': '美食甜点', 'theme.japanese-food': '日式料理', 'theme.coffee-shop': '咖啡馆', 'theme.forest': '森林', 'theme.ocean': '海洋', 'theme.cozy-home': '温馨家居', 'theme.space': '太空', 'theme.art-studio': '美术工作室',
  },
} as const;

export type TranslationKey = keyof typeof messages.en;
type Variables = Record<string, string | number>;

export function t(locale: Locale, key: TranslationKey, variables: Variables = {}): string {
  const template = messages[locale][key];
  if (template === undefined) throw new Error(`Missing translation: ${locale}.${key}`);
  return template.replace(/\{(\w+)\}/g, (_match, name: string) => {
    if (!(name in variables)) throw new Error(`Missing interpolation value: ${key}.${name}`);
    return String(variables[name]);
  });
}

export function localeFromBrowser(language: string | undefined): Locale {
  return language?.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en';
}

export function themeDisplayName(locale: Locale, themeId: string): string {
  return t(locale, `theme.${themeId}` as TranslationKey);
}

export const translationMessages = messages;
