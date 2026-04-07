// ============================================================
//  NeuralTrade Pro — data.js
//  All static data: stocks, news, patterns, alerts, strategies
// ============================================================

// ── TRANSLATIONS ─────────────────────────────────────────────
const LANG_MAP = {
  en: {
    chatSub: 'Market Intelligence',
    chatPlh: 'Ask about any stock…',
    qchips: ['Buy RELIANCE?', 'NIFTY outlook', 'Top gainers', 'Portfolio risk', 'WIPRO sell?']
  },
  ta: {
    chatSub: 'சந்தை நுண்ணறிவு',
    chatPlh: 'எந்த பங்கையும் கேளுங்கள்…',
    qchips: ['RELIANCE வாங்கலாமா?', 'NIFTY கணிப்பு', 'சிறந்த பங்குகள்', 'ஆபத்து பகுப்பாய்வு', 'WIPRO விற்கலாமா?']
  }
};

// ── STOCKS ───────────────────────────────────────────────────
const ALL_STOCKS = [
  { sym:'RELIANCE',   name:'Reliance Industries Ltd',    sector:'ENERGY',       price:2847.50, chg:42.30,  chgPct:1.51,  rsi:58.3, conf:78, signal:'STRONG BUY', trend:'BULLISH',     mktcap:'large', div:true,  hiVol:true,  near52h:false, near52l:false, target:2940,  sup:2780, res:2920 },
  { sym:'TCS',        name:'Tata Consultancy Services',  sector:'IT',           price:4012.80, chg:-28.50, chgPct:-0.71, rsi:49.1, conf:61, signal:'HOLD',       trend:'NEUTRAL',     mktcap:'large', div:true,  hiVol:false, near52h:false, near52l:false, target:4150,  sup:3900, res:4100 },
  { sym:'HDFCBANK',   name:'HDFC Bank Ltd',              sector:'BANKING',      price:1678.40, chg:22.60,  chgPct:1.37,  rsi:55.6, conf:72, signal:'BUY',        trend:'BULLISH',     mktcap:'large', div:true,  hiVol:false, near52h:false, near52l:false, target:1780,  sup:1620, res:1720 },
  { sym:'INFY',       name:'Infosys Ltd',                sector:'IT',           price:1842.15, chg:-12.30, chgPct:-0.66, rsi:47.8, conf:58, signal:'HOLD',       trend:'NEUTRAL',     mktcap:'large', div:true,  hiVol:false, near52h:false, near52l:false, target:1900,  sup:1790, res:1870 },
  { sym:'ADANIENT',   name:'Adani Enterprises Ltd',      sector:'CONGLOMERATE', price:2614.70, chg:87.40,  chgPct:3.46,  rsi:65.2, conf:81, signal:'STRONG BUY', trend:'STRONG BULL', mktcap:'large', div:false, hiVol:true,  near52h:true,  near52l:false, target:2800,  sup:2500, res:2700 },
  { sym:'ICICIBANK',  name:'ICICI Bank Ltd',             sector:'BANKING',      price:1204.35, chg:8.90,   chgPct:0.74,  rsi:53.4, conf:70, signal:'BUY',        trend:'BULLISH',     mktcap:'large', div:true,  hiVol:false, near52h:false, near52l:false, target:1290,  sup:1170, res:1240 },
  { sym:'BAJFINANCE', name:'Bajaj Finance Ltd',          sector:'BANKING',      price:7842.00, chg:214.00, chgPct:2.80,  rsi:62.1, conf:75, signal:'BUY',        trend:'BULLISH',     mktcap:'large', div:false, hiVol:true,  near52h:false, near52l:false, target:8200,  sup:7600, res:8000 },
  { sym:'WIPRO',      name:'Wipro Ltd',                  sector:'IT',           price:529.00,  chg:-7.50,  chgPct:-1.40, rsi:44.2, conf:48, signal:'SELL',       trend:'BEARISH',     mktcap:'large', div:true,  hiVol:false, near52h:false, near52l:false, target:490,   sup:505,  res:545  },
  { sym:'TATASTEEL',  name:'Tata Steel Ltd',             sector:'METALS',       price:142.00,  chg:5.60,   chgPct:4.10,  rsi:67.8, conf:73, signal:'BUY',        trend:'BULLISH',     mktcap:'large', div:true,  hiVol:true,  near52h:true,  near52l:false, target:160,   sup:135,  res:155  },
  { sym:'SUNPHARMA',  name:'Sun Pharmaceutical',         sector:'PHARMA',       price:1634.00, chg:30.50,  chgPct:1.90,  rsi:57.9, conf:69, signal:'BUY',        trend:'BULLISH',     mktcap:'large', div:true,  hiVol:false, near52h:false, near52l:false, target:1720,  sup:1580, res:1680 },
  { sym:'HINDUNILVR', name:'Hindustan Unilever',         sector:'FMCG',         price:2408.00, chg:-19.20, chgPct:-0.80, rsi:46.3, conf:52, signal:'HOLD',       trend:'NEUTRAL',     mktcap:'large', div:true,  hiVol:false, near52h:false, near52l:false, target:2480,  sup:2350, res:2450 },
  { sym:'M&M',        name:'Mahindra & Mahindra',        sector:'AUTO',         price:2871.00, chg:89.80,  chgPct:3.20,  rsi:63.5, conf:77, signal:'STRONG BUY', trend:'BULLISH',     mktcap:'large', div:true,  hiVol:true,  near52h:true,  near52l:false, target:3050,  sup:2750, res:2950 },
  { sym:'MARUTI',     name:'Maruti Suzuki India',        sector:'AUTO',         price:11240.0, chg:122.00, chgPct:1.10,  rsi:54.7, conf:66, signal:'BUY',        trend:'BULLISH',     mktcap:'large', div:true,  hiVol:false, near52h:false, near52l:false, target:11800, sup:10900,res:11500},
  { sym:'ONGC',       name:'Oil & Natural Gas Corp',     sector:'ENERGY',       price:264.00,  chg:-1.80,  chgPct:-0.68, rsi:48.1, conf:55, signal:'HOLD',       trend:'NEUTRAL',     mktcap:'large', div:true,  hiVol:false, near52h:false, near52l:false, target:280,   sup:250,  res:275  },
  { sym:'DRREDDYS',   name:"Dr Reddy's Laboratories",    sector:'PHARMA',       price:1298.00, chg:14.20,  chgPct:1.10,  rsi:51.6, conf:62, signal:'BUY',        trend:'BULLISH',     mktcap:'mid',   div:true,  hiVol:false, near52h:false, near52l:false, target:1380,  sup:1250, res:1340 },
  { sym:'FEDERALBNK', name:'Federal Bank Ltd',           sector:'BANKING',      price:186.00,  chg:4.20,   chgPct:2.30,  rsi:59.8, conf:68, signal:'BUY',        trend:'BULLISH',     mktcap:'mid',   div:true,  hiVol:true,  near52h:false, near52l:false, target:200,   sup:178,  res:194  },
  { sym:'IRFC',       name:'Indian Railway Fin Corp',    sector:'ENERGY',       price:229.00,  chg:-8.40,  chgPct:-3.50, rsi:35.2, conf:44, signal:'SELL',       trend:'BEARISH',     mktcap:'large', div:false, hiVol:false, near52h:false, near52l:true,  target:200,   sup:215,  res:245  },
  { sym:'NYKAA',      name:'FSN E-Commerce (Nykaa)',     sector:'FMCG',         price:182.00,  chg:9.10,   chgPct:5.30,  rsi:72.4, conf:64, signal:'HOLD',       trend:'NEUTRAL',     mktcap:'mid',   div:false, hiVol:true,  near52h:true,  near52l:false, target:195,   sup:170,  res:190  },
  { sym:'ZOMATO',     name:'Zomato Ltd',                 sector:'IT',           price:214.00,  chg:7.60,   chgPct:3.70,  rsi:68.9, conf:71, signal:'BUY',        trend:'BULLISH',     mktcap:'large', div:false, hiVol:true,  near52h:false, near52l:false, target:240,   sup:200,  res:225  },
  { sym:'PIDILITIND', name:'Pidilite Industries',        sector:'FMCG',         price:2940.00, chg:-5.10,  chgPct:-0.17, rsi:50.2, conf:58, signal:'HOLD',       trend:'NEUTRAL',     mktcap:'large', div:true,  hiVol:false, near52h:false, near52l:false, target:3050,  sup:2880, res:3000 },
];

// ── BOT STRATEGIES ────────────────────────────────────────────
const STRATS = [
  { id:'momentum', name:'Momentum',      desc:'Follows strong price trends'      },
  { id:'meanrev',  name:'Mean Reversion',desc:'Buys dips, sells peaks'           },
  { id:'breakout', name:'Breakout',      desc:'Trades support/resistance breaks' },
  { id:'aidriven', name:'AI Signal',     desc:'Trades on AI buy/sell signals'    },
];

// ── NEWS DATA ─────────────────────────────────────────────────
const NEWS_DATA = [
  { title:'RELIANCE Q3 profit surges 11% YoY, beats estimates by 7%',              src:'Economic Times',   sent:'pos', time:'2h ago'  },
  { title:'HDFC Bank NIM pressure eases in Q3; asset quality improves',             src:'Mint',             sent:'pos', time:'3h ago'  },
  { title:'Infosys raises FY25 revenue guidance to 4.5–5%',                         src:'Business Standard',sent:'pos', time:'4h ago'  },
  { title:'RBI holds repo rate steady at 6.5% in December meet',                    src:'Moneycontrol',     sent:'neu', time:'5h ago'  },
  { title:'Adani Ports secures ₹4,200 Cr container terminal contract',              src:'NDTV Profit',      sent:'pos', time:'6h ago'  },
  { title:'WIPRO Q3 revenue disappoints; guidance cut to flat growth',              src:'LiveMint',         sent:'neg', time:'7h ago'  },
  { title:'IRFC shares slide 3.5% as FII outflows continue',                        src:'ET Markets',       sent:'neg', time:'8h ago'  },
  { title:'Zomato reports 3.7% intraday gain on strong order volumes',              src:'Bloomberg',        sent:'pos', time:'9h ago'  },
  { title:'SEBI proposes stricter F&O margin requirements for retail traders',      src:'Reuters',          sent:'neg', time:'10h ago' },
  { title:'Bajaj Finance Q3 NII beats estimates; asset quality stable',             src:'CNBC TV18',        sent:'pos', time:'11h ago' },
];

// ── CANDLESTICK PATTERNS ──────────────────────────────────────
const PATTERNS = [
  { sym:'RELIANCE',  name:'Bullish Engulfing',      signal:'BULLISH', conf:'87%', desc:'Strong reversal pattern'        },
  { sym:'TCS',       name:'Doji',                   signal:'NEUTRAL', conf:'62%', desc:'Indecision at resistance'        },
  { sym:'ADANIENT',  name:'Morning Star',            signal:'BULLISH', conf:'91%', desc:'3-candle reversal signal'        },
  { sym:'WIPRO',     name:'Bearish Harami',          signal:'BEARISH', conf:'78%', desc:'Potential downtrend'             },
  { sym:'TATASTEEL', name:'Hammer',                  signal:'BULLISH', conf:'83%', desc:'Reversal at support'             },
  { sym:'IRFC',      name:'Shooting Star',           signal:'BEARISH', conf:'76%', desc:'Bearish reversal signal'         },
  { sym:'M&M',       name:'Three White Soldiers',    signal:'BULLISH', conf:'89%', desc:'Strong uptrend continuation'     },
  { sym:'HINDUNILVR',name:'Evening Star',            signal:'BEARISH', conf:'71%', desc:'3-candle reversal at peak'       },
  { sym:'ZOMATO',    name:'Piercing Line',           signal:'BULLISH', conf:'74%', desc:'Bullish momentum building'       },
];

// ── SMART ALERTS ─────────────────────────────────────────────
const ALERTS_DATA = [
  { ico:'📈', type:'b', title:'AI Buy Signal: RELIANCE',   desc:'RSI 58 + MACD bullish crossover. Target ₹2,940',    time:'2 min ago',  tag:'BUY'   },
  { ico:'🔥', type:'b', title:'Breakout Alert: TATASTEEL', desc:'Breaking above 52W high ₹142 with 2× volume',       time:'5 min ago',  tag:'BUY'   },
  { ico:'⚠️', type:'w', title:'Risk Warning: WIPRO',       desc:'RSI 72 — overbought. Consider taking profits',      time:'12 min ago', tag:'WATCH' },
  { ico:'📉', type:'s', title:'Sell Signal: IRFC',         desc:'RSI 35 declining + negative MACD. Support ₹215 broken', time:'18 min ago', tag:'SELL'  },
  { ico:'🌡', type:'w', title:'Market Mood Shift',         desc:'Sentiment turning cautious. 40% bearish headlines', time:'25 min ago', tag:'WATCH' },
  { ico:'🤖', type:'b', title:'AI Signal: ADANIENT',       desc:'Momentum score 8.1/10. Strong institutional buying', time:'30 min ago', tag:'BUY'  },
];