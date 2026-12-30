// Intersection of the bundled DejaVu Sans regular and bold Unicode maps.
const printable = /[\u{20}-\u{7e}\u{a0}-\u{2e9}\u{2ec}-\u{2ee}\u{2f3}\u{2f7}\u{300}-\u{34f}\u{351}-\u{353}\u{357}-\u{358}\u{35a}\u{35c}-\u{362}\u{370}-\u{377}\u{37a}-\u{37f}\u{384}-\u{38a}\u{38c}\u{38e}-\u{3a1}\u{3a3}-\u{525}\u{531}-\u{556}\u{559}-\u{55f}\u{561}-\u{587}\u{589}-\u{58a}\u{5b0}-\u{5c3}\u{5c6}-\u{5c7}\u{5d0}-\u{5ea}\u{5f0}-\u{5f4}\u{606}-\u{607}\u{609}-\u{60a}\u{60c}\u{615}\u{61b}\u{61f}\u{621}-\u{63a}\u{640}-\u{655}\u{657}\u{65a}\u{660}-\u{670}\u{674}\u{679}-\u{6bf}\u{6c6}-\u{6c8}\u{6cb}-\u{6cc}\u{6ce}\u{6d0}\u{6d5}\u{6f0}-\u{6f9}\u{7c0}-\u{7e7}\u{7eb}-\u{7f5}\u{7f8}-\u{7fa}\u{e3f}\u{e81}-\u{e82}\u{e84}\u{e87}-\u{e88}\u{e8a}\u{e8d}\u{e94}-\u{e97}\u{e99}-\u{e9f}\u{ea1}-\u{ea3}\u{ea5}\u{ea7}\u{eaa}-\u{eab}\u{ead}-\u{eb9}\u{ebb}-\u{ebd}\u{ec0}-\u{ec4}\u{ec6}\u{ec8}-\u{ecd}\u{ed0}-\u{ed9}\u{edc}-\u{edd}\u{10a0}-\u{10c5}\u{10d0}-\u{10fc}\u{1401}-\u{1407}\u{1409}-\u{141b}\u{141d}-\u{1435}\u{1437}-\u{144a}\u{144c}-\u{1452}\u{1454}-\u{14bd}\u{14c0}-\u{14ea}\u{14ec}-\u{1507}\u{1510}-\u{153e}\u{1540}-\u{1550}\u{1552}-\u{156a}\u{1574}-\u{1585}\u{158a}-\u{1596}\u{15a0}-\u{15af}\u{15de}\u{15e1}\u{1646}-\u{1647}\u{166e}-\u{1676}\u{1680}-\u{169c}\u{1d00}-\u{1d14}\u{1d16}-\u{1d23}\u{1d26}-\u{1d2e}\u{1d30}-\u{1d5b}\u{1d5d}-\u{1d6a}\u{1d77}-\u{1d78}\u{1d7b}\u{1d7d}\u{1d85}\u{1d9b}-\u{1dbf}\u{1dc4}-\u{1dc9}\u{1e00}-\u{1efb}\u{1f00}-\u{1f15}\u{1f18}-\u{1f1d}\u{1f20}-\u{1f45}\u{1f48}-\u{1f4d}\u{1f50}-\u{1f57}\u{1f59}\u{1f5b}\u{1f5d}\u{1f5f}-\u{1f7d}\u{1f80}-\u{1fb4}\u{1fb6}-\u{1fc4}\u{1fc6}-\u{1fd3}\u{1fd6}-\u{1fdb}\u{1fdd}-\u{1fef}\u{1ff2}-\u{1ff4}\u{1ff6}-\u{1ffe}\u{2000}-\u{2064}\u{206a}-\u{2071}\u{2074}-\u{208e}\u{2090}-\u{209c}\u{20a0}-\u{20b5}\u{20b8}-\u{20ba}\u{20bd}\u{20d0}-\u{20d1}\u{20d6}-\u{20d7}\u{20db}-\u{20dc}\u{20e1}\u{2100}-\u{2109}\u{210b}-\u{2149}\u{214b}\u{214e}\u{2150}-\u{2185}\u{2189}\u{2190}-\u{2311}\u{2318}-\u{2319}\u{231c}-\u{2321}\u{2324}-\u{2328}\u{232b}-\u{232c}\u{2373}-\u{2375}\u{237a}\u{237d}\u{2387}\u{2394}\u{239b}-\u{23ae}\u{23ce}-\u{23cf}\u{23e3}\u{23e5}\u{23e8}\u{2422}-\u{2423}\u{2460}-\u{2469}\u{2500}-\u{269c}\u{269e}-\u{26b8}\u{26c0}-\u{26c3}\u{26e2}\u{2701}-\u{2704}\u{2706}-\u{2709}\u{270c}-\u{2727}\u{2729}-\u{274b}\u{274d}\u{274f}-\u{2752}\u{2756}\u{2758}-\u{275e}\u{2761}-\u{2794}\u{2798}-\u{27af}\u{27b1}-\u{27be}\u{27c5}-\u{27c6}\u{27e0}\u{27e6}-\u{27eb}\u{27f0}-\u{28ff}\u{2906}-\u{2907}\u{290a}-\u{290b}\u{2940}-\u{2941}\u{2983}-\u{2984}\u{29ce}-\u{29d5}\u{29eb}\u{29fa}-\u{29fb}\u{2a00}-\u{2a02}\u{2a0c}-\u{2a1c}\u{2a2f}\u{2a6a}-\u{2a6b}\u{2a7d}-\u{2aa0}\u{2aae}-\u{2aba}\u{2af9}-\u{2afa}\u{2b00}-\u{2b1a}\u{2b1f}-\u{2b24}\u{2b53}-\u{2b54}\u{2c60}-\u{2c77}\u{2c79}-\u{2c7f}\u{2d00}-\u{2d25}\u{2d30}-\u{2d65}\u{2d6f}\u{2e18}\u{2e1f}\u{2e22}-\u{2e25}\u{2e2e}\u{4dc0}-\u{4dff}\u{a4d0}-\u{a4ff}\u{a644}-\u{a647}\u{a64c}-\u{a64d}\u{a650}-\u{a651}\u{a654}-\u{a657}\u{a662}-\u{a66e}\u{a68a}-\u{a68d}\u{a694}-\u{a695}\u{a698}-\u{a699}\u{a708}-\u{a716}\u{a71b}-\u{a71f}\u{a722}-\u{a72b}\u{a730}-\u{a741}\u{a746}-\u{a74b}\u{a74e}-\u{a753}\u{a756}-\u{a757}\u{a764}-\u{a767}\u{a780}-\u{a783}\u{a789}-\u{a78e}\u{a790}-\u{a791}\u{a7a0}-\u{a7aa}\u{a7f8}-\u{a7ff}\u{ef00}-\u{ef19}\u{f400}-\u{f426}\u{f428}-\u{f441}\u{f6c5}\u{fb00}-\u{fb06}\u{fb13}-\u{fb17}\u{fb1d}-\u{fb36}\u{fb38}-\u{fb3c}\u{fb3e}\u{fb40}-\u{fb41}\u{fb43}-\u{fb44}\u{fb46}-\u{fb4f}\u{fb52}-\u{fba3}\u{fbaa}-\u{fbad}\u{fbd3}-\u{fbdc}\u{fbde}-\u{fbdf}\u{fbe4}-\u{fbe9}\u{fbfc}-\u{fbff}\u{fe00}-\u{fe0f}\u{fe20}-\u{fe23}\u{fe70}-\u{fe74}\u{fe76}-\u{fefc}\u{feff}\u{fff9}-\u{fffd}\u{10300}-\u{1031e}\u{10320}-\u{10323}\u{1d300}-\u{1d356}\u{1d538}-\u{1d539}\u{1d53b}-\u{1d53e}\u{1d540}-\u{1d544}\u{1d546}\u{1d54a}-\u{1d550}\u{1d552}-\u{1d56b}\u{1d7d8}-\u{1d7e1}\u{1f030}-\u{1f093}\u{1f0a0}-\u{1f0ae}\u{1f0b1}-\u{1f0be}\u{1f0c1}-\u{1f0cf}\u{1f0d1}-\u{1f0df}\u{1f311}-\u{1f318}\u{1f42d}-\u{1f42e}\u{1f431}\u{1f435}\u{1f600}-\u{1f623}\u{1f625}-\u{1f62b}\u{1f62d}-\u{1f640}\u{1f643}]/u;
const contact = /[📞📱☎☏📲📧📩📨✉📬🔗🌐💻📍🏠\uf095\uf098\uf0e0\uf003\uf08c\uf0e1\uf09b\uf113\uf0c1\uf0ac\uf041\uf10b\uf3c5\uf879]/u;
const bullets = /[▪▫‣◦●○◆◇►▸▶➤➔➢➣➥✓✔❖★✦→■□➜◉⬥\uf0b7\uf0d8\uf0fc\uf0a7\uf076]/u;
const cp = c => 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4,'0');
export function inspectText(input) {
  const issues = [];
  const lines = input.replace(/\r\n?/g,'\n').split('\n');
  const text = lines.map((line,i) => {
    let out = '';
    for (const m of line.matchAll(/\p{Extended_Pictographic}[\ufe0e\ufe0f]?(?:\u200d\p{Extended_Pictographic}[\ufe0e\ufe0f]?)*|./gsu)) {
      const raw=m[0], c=String.fromCodePoint(raw.codePointAt(0)), pos=m.index;
      let kind, fix='';
      if (contact.test(c)) {
        kind='Contact icon';
        if(out && !/\s$/.test(out) && line[pos+raw.length] && !/\s/.test(line[pos+raw.length])) fix=' ';
      } else if(bullets.test(c) && (!out.trim() || c.charCodeAt(0)>=0xf000 && c.charCodeAt(0)<=0xf8ff)) {
        kind='Custom bullet';
        fix='•'+(/^\s/.test(line.slice(pos+raw.length))?'':' ');
      } else if((/[\u200c\u200d]/.test(c) && /^[\x00-\x7f]*$/.test(line.slice(Math.max(0,pos-1),pos)+line.slice(pos+1,pos+2))) || /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u00ad\u200b\u200e\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/u.test(c)) kind='Hidden character';
      else if(/[\t\u00a0\u2000-\u200a\u202f\u3000\u2028\u2029]/u.test(c)) {
        kind='Unusual spacing';
        fix=/[\u2028\u2029]/.test(c)?'\n':' ';
      } else if(/[ﬀ-ﬆ]/u.test(c)) {
        kind='Joined letters';
        fix=c.normalize('NFKC');
      } else if(c==='\ufffd'||/[\ue000-\uf8ff]/.test(c)||[...raw].some(x=>!printable.test(x))) {
        kind='Review manually';
        fix=raw;
      } else {out+=raw;continue;}
      issues.push({line:i+1,pos,raw,code:cp(c),kind,fix});
      out+=fix;
    }
    return out;
  }).join('\n');
  const manual=issues.filter(x=>x.raw===x.fix).length;
  const types=new Set(issues.filter(x=>!['Unusual spacing','Joined letters'].includes(x.kind)).map(x=>x.kind));
  return {text,issues,manual,fixed:issues.length-manual,penalty:Math.min(3,types.size)};
}
