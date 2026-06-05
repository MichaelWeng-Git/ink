"use client";

import { useState } from "react";

const INITIALS = [
  "",
  "b", "p", "m", "f",
  "d", "t", "n", "l",
  "g", "k", "h",
  "j", "q", "x",
  "zh", "ch", "sh", "r",
  "z", "c", "s",
];

const FINALS = [
  "a", "o", "e", "i", "u", "ü",
  "ai", "ei", "ao", "ou",
  "an", "en", "ang", "eng",
  "er", "ia", "ie", "iao", "iou",
  "ian", "in", "iang", "ing", "iong",
  "ua", "uo", "uai", "uei",
  "uan", "uen", "uang", "ueng",
  "üe", "üan", "ün",
];

// Minimal validity table — many initial × final combinations don't exist.
// We mark valid ones by the standard pinyin syllabary.
const VALID = new Set([
  // 0-initial
  "a","o","e","ai","ei","ao","ou","an","en","ang","eng","er",
  "ya","yo","ye","yao","you","yan","yin","yang","ying","yong",
  "wa","wo","wai","wei","wan","wen","wang","weng",
  "yu","yue","yuan","yun","yi","wu",
  // b, p, m, f
  "ba","bo","bai","bei","bao","ban","ben","bang","beng","bi","bie","biao","bian","bin","bing","bu",
  "pa","po","pai","pei","pao","pou","pan","pen","pang","peng","pi","pie","piao","pian","pin","ping","pu",
  "ma","mo","me","mai","mei","mao","mou","man","men","mang","meng","mi","mie","miao","miu","mian","min","ming","mu",
  "fa","fo","fei","fou","fan","fen","fang","feng","fu",
  // d, t, n, l
  "da","de","dai","dei","dao","dou","dan","den","dang","deng","di","die","diao","diu","dian","ding","du","duo","dui","duan","dun","dong",
  "ta","te","tai","tao","tou","tan","tang","teng","ti","tie","tiao","tian","ting","tu","tuo","tui","tuan","tun","tong",
  "na","nai","nei","nao","nou","nan","nen","nang","neng","ni","nie","niao","niu","nian","nin","niang","ning","nu","nuo","nuan","nü","nüe","nong",
  "la","le","lai","lei","lao","lou","lan","lang","leng","li","lia","lie","liao","liu","lian","lin","liang","ling","lu","luo","luan","lun","lü","lüe","long",
  // g, k, h
  "ga","ge","gai","gei","gao","gou","gan","gen","gang","geng","gu","gua","guo","guai","gui","guan","gun","guang","gong",
  "ka","ke","kai","kao","kou","kan","ken","kang","keng","ku","kua","kuo","kuai","kui","kuan","kun","kuang","kong",
  "ha","he","hai","hei","hao","hou","han","hen","hang","heng","hu","hua","huo","huai","hui","huan","hun","huang","hong",
  // j, q, x
  "ji","jia","jie","jiao","jiu","jian","jin","jiang","jing","ju","jue","juan","jun","jiong",
  "qi","qia","qie","qiao","qiu","qian","qin","qiang","qing","qu","que","quan","qun","qiong",
  "xi","xia","xie","xiao","xiu","xian","xin","xiang","xing","xu","xue","xuan","xun","xiong",
  // zh, ch, sh, r
  "zha","zhe","zhi","zhai","zhei","zhao","zhou","zhan","zhen","zhang","zheng","zhu","zhua","zhuo","zhuai","zhui","zhuan","zhun","zhuang","zhong",
  "cha","che","chi","chai","chao","chou","chan","chen","chang","cheng","chu","chua","chuo","chuai","chui","chuan","chun","chuang","chong",
  "sha","she","shi","shai","shei","shao","shou","shan","shen","shang","sheng","shu","shua","shuo","shuai","shui","shuan","shun","shuang",
  "re","ri","rao","rou","ran","ren","rang","reng","ru","ruo","rui","ruan","run","rong",
  // z, c, s
  "za","ze","zi","zai","zao","zou","zan","zen","zang","zeng","zu","zuo","zui","zuan","zun","zong",
  "ca","ce","ci","cai","cao","cou","can","cen","cang","ceng","cu","cuo","cui","cuan","cun","cong",
  "sa","se","si","sai","sao","sou","san","sen","sang","seng","su","suo","sui","suan","sun","song",
]);

function speak(text: string, tone: 1 | 2 | 3 | 4 = 1) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const utter = new SpeechSynthesisUtterance(addTone(text, tone));
  utter.lang = "zh-CN";
  utter.rate = 0.8;
  const voices = window.speechSynthesis.getVoices();
  const zh = voices.find((v) => v.lang.toLowerCase().startsWith("zh"));
  if (zh) utter.voice = zh;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utter);
}

function addTone(syllable: string, tone: 1 | 2 | 3 | 4): string {
  // Simple: add tone number after — most TTS engines understand
  return syllable + tone;
}

function syllableFor(initial: string, final: string): string | null {
  // Build raw, then check validity table — handles spelling rules approximately.
  let raw = initial + final;
  // y/w rules for null-initial
  if (initial === "") {
    if (final.startsWith("i")) raw = "y" + (final === "i" ? "i" : final.slice(1));
    else if (final.startsWith("u")) raw = "w" + (final === "u" ? "u" : final.slice(1));
    else if (final === "ü") raw = "yu";
    else if (final === "üe") raw = "yue";
    else if (final === "üan") raw = "yuan";
    else if (final === "ün") raw = "yun";
    else raw = final;
  }
  // j/q/x + ü drops umlaut
  if (["j", "q", "x"].includes(initial) && final.startsWith("ü")) {
    raw = initial + "u" + final.slice(1);
  }
  // n/l keep ü
  return VALID.has(raw) ? raw : null;
}

export default function PinyinTable() {
  const [hover, setHover] = useState<string | null>(null);

  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="bg-muted">
            <th className="sticky left-0 bg-muted z-10 p-2 text-xs uppercase tracking-[0.15em] text-muted-foreground font-medium border-r border-border">
              ↓ initial
            </th>
            {FINALS.map((f) => (
              <th
                key={f}
                className="p-2 text-xs font-mono text-muted-foreground border-l border-border"
              >
                {f}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {INITIALS.map((init) => (
            <tr key={init || "ø"} className="border-t border-border">
              <th className="sticky left-0 bg-background z-10 p-2 text-sm font-mono font-medium border-r border-border text-foreground">
                {init || "—"}
              </th>
              {FINALS.map((f) => {
                const syl = syllableFor(init, f);
                if (!syl) {
                  return (
                    <td
                      key={f}
                      className="border-l border-border bg-muted/30"
                    />
                  );
                }
                const key = `${init}-${f}`;
                const showTones = hover === key;
                return (
                  <td
                    key={f}
                    className="border-l border-border p-0 align-middle relative"
                    onMouseEnter={() => setHover(key)}
                    onMouseLeave={() => setHover(null)}
                  >
                    <button
                      onClick={() => speak(syl, 1)}
                      className="w-full px-2 py-2 text-foreground hover:bg-cinnabar-soft hover:text-cinnabar transition-colors text-[13px] font-medium"
                    >
                      {syl}
                    </button>
                    {showTones && (
                      <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1 pb-1">
                        {[1, 2, 3, 4].map((t) => (
                          <button
                            key={t}
                            onClick={() => speak(syl, t as 1 | 2 | 3 | 4)}
                            className="w-2.5 h-2.5 rounded-full hover:scale-125 transition-transform"
                            style={{ background: `var(--tone-${t})` }}
                            aria-label={`Tone ${t}`}
                          />
                        ))}
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
