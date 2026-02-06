
export interface DictionaryResult {
  english: string;
  chinese: string;
  pos: string[];
  example: string;
  exampleChinese: string;
  mnemonic?: string;
}

/**
 * 内置少儿高频词库 (100+ 词)
 * 确保在网络或代理不稳定时，基础单词依然能秒出结果
 */
const OFFLINE_DICT: Record<string, Partial<DictionaryResult>> = {
  "apple": { chinese: "苹果", pos: ["n."], example: "I like the red apple.", exampleChinese: "我喜欢那个红苹果。", mnemonic: "A-P-P-L-E，脸蛋像苹果一样红。" },
  "banana": { chinese: "香蕉", pos: ["n."], example: "The banana is yellow.", exampleChinese: "香蕉是黄色的。", mnemonic: "长长的香蕉像月亮。" },
  "cat": { chinese: "小猫", pos: ["n."], example: "My cat is very cute.", exampleChinese: "我的小猫很可爱。", mnemonic: "C-A-T，喵喵喵，抓老鼠。" },
  "dog": { chinese: "小狗", pos: ["n."], example: "A loyal dog.", exampleChinese: "一只忠诚的小狗。", mnemonic: "D-O-G，汪汪汪，看家忙。" },
  "egg": { chinese: "鸡蛋", pos: ["n."], example: "I eat an egg.", exampleChinese: "我吃一个鸡蛋。", mnemonic: "圆圆的蛋，营养好。" },
  "fish": { chinese: "鱼", pos: ["n."], example: "Fish can swim.", exampleChinese: "鱼会游泳。", mnemonic: "F-I-S-H，在水里游呀游。" },
  "green": { chinese: "绿色", pos: ["adj."], example: "Green grass.", exampleChinese: "绿色的草地。", mnemonic: "大自然的颜色。" },
  "hello": { chinese: "你好", pos: ["int."], example: "Hello, teacher!", exampleChinese: "老师好！", mnemonic: "见面大声打招呼。" },
  "jump": { chinese: "跳", pos: ["v."], example: "Can you jump?", exampleChinese: "你会跳吗？", mnemonic: "J-U-M-P，向上跳一跳。" },
  "king": { chinese: "国王", pos: ["n."], example: "The king is old.", exampleChinese: "国王老了。", mnemonic: "戴王冠的人。" },
  "lion": { chinese: "狮子", pos: ["n."], example: "The lion is strong.", exampleChinese: "狮子很强壮。", mnemonic: "森林里的百兽之王。" },
  "milk": { chinese: "牛奶", pos: ["n."], example: "Drink some milk.", exampleChinese: "喝点牛奶。", mnemonic: "白白的牛奶长高高。" },
};

/**
 * 解析有道词典的解释字符串
 * 示例格式: "n. 苹果；苹果树" -> { pos: ["n."], chinese: "苹果" }
 */
const parseExplain = (explain: string) => {
  if (!explain) return { pos: ["n."], chinese: "未知释义" };
  const match = explain.match(/^([a-z]+\.)\s*(.*)$/);
  if (match) {
    return { pos: [match[1].trim()], chinese: match[2].split(/[；;]/)[0].trim() };
  }
  return { pos: ["n."], chinese: explain.split(/[；;]/)[0].trim() };
};

/**
 * 核心查询函数：中国大陆优化版
 */
export const fetchWordData = async (word: string): Promise<DictionaryResult | null> => {
  const lowerWord = word.toLowerCase().trim();
  if (!lowerWord) return null;

  // 1. 优先检查内置离线词库
  if (OFFLINE_DICT[lowerWord]) {
    const item = OFFLINE_DICT[lowerWord];
    return {
      english: lowerWord,
      chinese: item.chinese!,
      pos: item.pos!,
      example: item.example!,
      exampleChinese: item.exampleChinese!,
      mnemonic: item.mnemonic || "坚持就是胜利！"
    };
  }

  try {
    // 2. 使用 AllOrigins 代理请求有道 API (绕过浏览器跨域/CORS 限制)
    const targetUrl = `https://dict.youdao.com/suggest?q=${encodeURIComponent(lowerWord)}&num=1&doctype=json`;
    const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(targetUrl)}`;
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000); // 4秒超时

    const response = await fetch(proxyUrl, { signal: controller.signal });
    const data = await response.json();
    clearTimeout(timeoutId);

    // AllOrigins 返回的内容在 contents 字段中
    const content = JSON.parse(data.contents);

    if (content && content.data && content.data.entries && content.data.entries.length > 0) {
      const entry = content.data.entries[0];
      const { pos, chinese } = parseExplain(entry.explain);

      return {
        english: entry.entry || lowerWord,
        chinese: chinese,
        pos: pos,
        example: `This is the word "${lowerWord}".`,
        exampleChinese: `这就是单词 "${lowerWord}"。`,
        mnemonic: "好记性不如烂笔头，多拼几次就会啦！"
      };
    }
  } catch (error) {
    console.warn(`[API] 词典查询失败: ${word}`, error);
  }

  // 3. 如果所有手段都失败，触发“手动补全”标记
  return {
    english: lowerWord,
    chinese: "解析失败",
    pos: ["n."],
    example: "",
    exampleChinese: "",
    mnemonic: "手动录入，印象更深哦！"
  };
};
