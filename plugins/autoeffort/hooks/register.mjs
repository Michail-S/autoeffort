const levels = ['low', 'medium', 'high', 'xhigh'];
const raise = level => levels[Math.min(3, levels.indexOf(level) + 1)];
const failure = /\b(?:still (?:get(?:ting)? (?:the |an )?error|broken|fails?|crashes|wrong|not (?:working|fixed|solved)|does(?:n't| not) (?:work|help))|did(?:n't| not) (?:work|fix|help|solve)|same (?:issue|error|problem|bug)|try again|failed again|already tried|regressed again|immer noch|erneut versuchen|geht nicht|funktioniert (?:noch )?nicht|no immer|gaht n[oö]d)\b/i;
const continuation = /^(?:yes|yep|ok(?:ay)?|do it|go ahead|go on|continue|keep going|finish (?:it|that)|carry on|proceed|implement (?:it|that|the plan)|same (?:for|here)|do the same|as above|ja|weiter|mach weiter|mach das|setz das um|mach wiiter|fahr fort)\b/i;
const hard = /\b(?:race conditions?|deadlocks?|concurren(?:t|cy)|intermittent(?:ly)?|corrupt(?:ion|ed)?|data loss|desync\w*|flaky|distributed systems?|memory leaks?|production outage|physics engine|root cause|multiplayer sync\w*|inconsistent state|double (?:charges?|payments?)|(?:charged?|charges|billed|bills?) (?:\w+ ){0,3}twice|(?:crash|fail)\w* under load|non[ -]?deterministic|lost updates?|out of memory|cannot reproduce|hard to reproduce|zero[ -]downtime|datenverlust|speicherleck|sporadisch\w*|ursachenanalyse|wettlaufsituation)\b/i;
const complex = /\b(?:crash\w*|integrat\w*|connect|rebuild|implement|synchroni\w*|random\w*|regression|upload|refund|persist\w*|tokens?|sessions?|login|password|sign[ -]?in|production|delete|transactions?|webhooks?|billing|routing|cache|infrastructure|encryption|server|architect\w*|refactor\w*|migrat\w*|redesign\w*|rewrit\w*|database\w*|schema|auth\w*|permissions?|payments?|checkout|security|backend|full[ -]?stack|entire|all files|site[ -]?wide|project[ -]?wide|physics|network\w*|3d|webgl|complex|performance|deploy\w*|investigate|debug|major|datenbank\w*|umbauen|komplett\w*|zahlung\w*|absturz|schnittstelle|berechtigungen|untersuche|api|proxy|oauth|ci\/cd|pipeline|build failures?|rollback|multiplayer|rendering|latency|storage|race|cross[ -]cutting|multi[ -]tenant|rate limits?)\b/i;
const small = /\b(?:typos?|spelling|punctuation|misspell\w*|capitalization|capitalisation|font[ -]size|padding|margins?|colou?rs?|border[ -]radius|font[ -]weight|whitespace|indentation|line[ -]height|tippfehler|schreibfehler|rechtschreibung|farbe|schriftgroesse|schriftgrad|schriftfarbe|abstaende|abstand|randabstand)\b/i;
const routine = /\b(?:css|navbar|navigation|alignment|buttons?|tooltips?|mobile|layout|spacing|components?|dropdown|modal|animations?|small bug|minor bug|(?:minor|small) (?:ui )?glitch|unit tests?|readme|docs|documentation|labels?|icon|footer|header|link|sidebar|placeholder|banner|styles?|copy|responsive|spin(?:ner)?|text|alt[ -]text|hover|dark mode|menu|title|headings?|accessibility|contrast|strings?|translations?|toggle|badge|checkbox|abstand|schaltflaeche|kleinen fehler|menue|ueberschrift|beschriftung|logo|knopf|fusszeile)\b/i;
const broadScope = /\b(?:all (?:files|pages|modules|services|packages|buttons|components|routes|cards|screens|devices|customers|users|tenants|endpoints)|across|every(?:where)?|repo[ -]wide|site[ -]wide|codebase|whole project|multiple (?:files|services|modules|packages|repos)|entire|ueberall|alle dateien|allen seiten)\b/i;
const minorAction = /\b(?:fix|change|adjust|correct|update|set|reduce|increase|decrease|remove|edit|replace|rename|tweak|make|move|align|hide|show|style|add|translate|aendere|passe|korrigiere?|behebe|verschiebe|mach|ersetze|fixe|anpassen|korrigieren|aendern)\b/i;
const broken = /\b(?:bug|issue|broken|not working|error|fails?|failure|logic|state|crash\w*|incorrect|wrong|why|warum|fehler|kaputt)\b/i;
const question = /^(?:what (?:is|are|does)|why (?:is|does)|where (?:is|are)|explain|describe|define|how (?:do|can|would) i|how to|was (?:ist|sind|bedeutet)|erklaere|wie kann ich)\b/i;
const projectVerb = /\b(?:build(?:ing)?|rebuild(?:ing)?|creat(?:e|ing)|make|making|develop(?:ing)?|design(?:ing)?|redesign|revamp|overhaul|implement|code|launch|ship|generate|erstelle?|baue?|entwickle|gestalte|programmiere|mach|mache)\b/gi;
const projectNoun = /\b(?:web[ -]?site|site|webseite|homepage|online store|web[ -]?app(?:lication)?|app(?:lication)?|game|spiel|shop|webshop|plattform|platform|saas|online[ -]?shop|anwendung)\b/i;
const partialScope = /\b(?:for|on|in|to|of|from|into|inside|about|within|like|fuer|auf|von|button|navbar|footer|header|section|component|page|widget|feature|slider|menu|icon|logo|mockup|plan|prompt|test|fix|bug|assets?|plugin|mod|level|character|mechanic|config|copy|style|animation|tutorial|demo of|examples?|links?|without|not|kein\w*)\b/i;
const partAfter = /^(?:'s\b|[ -]+(?:only in|navigation|nav|menu|logo|assets?|buttons?|header|footer|form|section|page|sidebar|layout|theme|banner|template|component|feature|settings|copy|text|icon|plugin|mod|mode|level|controller|mechanic|engine|character|hud|ui|animation|plan|prompt|test|bug|performance|speed|loading|colou?r|font|style|design system|map|balance|over|to work|responsive|faster|mobile|accessible|work|compatible|integration|documentation|configuration|look|feel|more|smaller|bigger|darker|lighter|load|schneller|responsiv)\b)/i;
const repaintProject = /^(?:please )?(?:make|turn|repaint|change) (?:the |this |our |my |your )?(?:site|website|web[ -]?app|app|game) (?:background |theme )?(?:to )?(?:(?:bright|light|dark|deep) )?(?:blue|green|yellow|red|purple|teal|white|black|orange|pink|gr[ae]y|navy|mint|indigo|cyan|maroon|gold|brown|beige|coral|violet|transparent|#[a-f0-9]{3,8})[.!?]?$/i;
const structuralChange = /\b(?:migration|migrate|rewrite|refactor|replace|move|redesign|rebuild|rollout|deploy)\b/i;
const highRisk = /\b(?:payments?|auth(?:entication|orization)?|billing|banking|credentials?|production|permissions?|customers? data|checkout|all tenants|financial|multi[ -]tenant|production database)\b/i;
const majorWork = /\b(?:major|big|complex|large|substantial|full[ -]?stack|end[ -]to[ -]end|complete|enterprise|grosse\w*|komplex\w*)\b.{0,54}\b(?:feature|functionality|workflow|integration|system|migration|redesign|rewrite|dashboard|modul|funktion)\b/i;
const nonTaskHeading = /^(?:(?:please|bitte) )?(?:(?:tasks|changes|to[ -]?do|fixes|checklist|aufgaben|aenderungen|here(?:'s| is) (?:what i (?:need|want)|the list)|my (?:tasks|list|changes))|(?:do|make|apply|implement|handle|complete|here are) (?:these|the following)(?: \w+){0,4}|please|bitte)\s*:?$/i;
const taskMarker = /^(?:[-*+•]|\d{1,6}[.)])\s+(?:\[[ xX]\]\s*)?/;
const inlineTasks = /(?:(?:[;,+&]|[.!?](?=\s))|\b(?:and|then|plus|also|und|dann|ausserdem)\b)\s*(?=(?:(?:please|also|then|bitte|and|und|dann)\s+){0,2}(?:fix|update|add|change|implement|create|build|rebuild|develop|design|correct|rewrite|remove|make|redesign|investigate|integrate|refactor|debug|adjust|replace|delete|migrate|deploy|test|set|korrigiere|entferne|behebe|baue|erstelle|ändere|aendere)\b)/i;
const transliteration = {
  '’': "'",
  'ä': 'ae',
  'ü': 'ue',
  'ö': 'oe',
  'ß': 'ss'
};
const normalizeTask = s => s.toLowerCase().replace(/[’äüöß]/g, c => transliteration[c]).replace(/\s+/g, ' ').trim();
const negative = /\b(?:don't|do not|never|no need to|without|avoid|instead of|ignore|do not need to|not asking (?:you )?to|nicht (?=die|das|den|neu|bauen|erstellen)|keine?)\b[^,;.!?]{0,180}/gi;

function routingText(input) {
  return normalizeTask(input).replace(/\b(?:do not|don't) (?:forget|fail) to\b/g, '').replace(negative, part => {
    const stop = part.search(/\b(?:but|just|only|instead|sondern|nur|aber)\b/i);
    return stop < 0 ? ' ' : part.slice(stop);
  }).trim();
}

function fullBuild(s) {
  if (!projectNoun.test(s) || question.test(s) || repaintProject.test(s)) return false;
  if (/\b(?:whole|complete|full|entire|new|brand new|komplette|neue) (?:website|site|app|game|webseite|spiel) (?:from scratch|from the ground up|redesign|rebuild|entwickeln|bauen|erstellen)\b/.test(s)) return true;
  const request = s.match(/\b(?:i|we) (?:need|want|would like) (?:a|an) (?:[\w-]+ ){0,5}?(?:website|site|app|game|web app|web application|online store|webshop)\b/);
  if (request && !partialScope.test(request[0].replace('would like', '')) && !partAfter.test(s.slice(request.index + request[0].length))) return true;
  for (const m of s.matchAll(projectVerb)) {
    if (/\b(?:when i|how to|already|used to|example|example of|to explain|whether to) $/.test(s.slice(Math.max(0, m.index - 20), m.index))) continue;
    const tail = s.slice(m.index + m[0].length, m.index + 185);
    const noun = projectNoun.exec(tail);
    if (!noun) continue;
    const scope = tail.slice(0, noun.index);
    const after = tail.slice(noun.index + noun[0].length);
    if (!partialScope.test(scope) && !/[.;!?]/.test(scope) && !partAfter.test(after)) return true;
  }
  return false;
}

export function parseTasks(text) {
  const lines = [];
  let fence = '';
  let marked = false;
  for (const line of text.split(/\r?\n/)) {
    const start = line.trimStart();
    if (fence) {
      if (start.startsWith(fence) && (/^`+\s*$/.test(start) || /^~+\s*$/.test(start))) fence = '';
      continue;
    }
    if (/^(?:```|~~~)/.test(start)) {
      fence = start.match(/^`{3,}|^~{3,}/)[0];
      continue;
    }
    if (!start || /^>|^(?:[-*+•]|\d{1,6}[.)])\s+\[[xX]\](?:\s|$)/.test(start)) continue;
    const clean = start.replace(/`[^`\n]{1,4000}`|"[^"\n]{1,4000}"|“[^”\n]{1,4000}”/g, '<literal>').trim();
    const numbered = /^1[.)]\s/.test(clean) && /\s2[.)]\s/.test(clean);
    if (numbered) {
      for (const entry of clean.split(/\s(?=\d{1,4}[.)]\s+[A-Za-zÀ-ÿ])/)) lines.push({
        bullet: true,
        body: entry.replace(taskMarker, '')
      });
      marked = true;
      continue;
    }
    const match = taskMarker.exec(clean);
    const body = match ? clean.slice(match[0].length) : clean;
    if (!body) continue;
    if (match) marked = true;
    lines.push({
      bullet: !!match,
      body
    });
  }
  if (marked) {
    const groups = [[]];
    for (const line of lines) {
      if (line.bullet) groups.push([]);
      groups[groups.length - 1].push(line.body);
    }
    const items = groups.slice(1).map(g => g.join(' '));
    return {
      intro: groups[0].join(' '),
      items
    };
  }
  const items = lines.flatMap(line => line.body.split(inlineTasks)).map(s => s.trim()).filter(Boolean);
  if (items.length > 1) {
    const work = items.filter(x => {
      const task = routingText(x);
      return task.length > 1 && !nonTaskHeading.test(task) && !/^(?:please|thanks|thank you|bitte|if possible|when you can|if you can|also|and|now|then|und|dann|yes|ok(?:ay)?)[,.! ]*$/.test(task);
    });
    if (work.length) return {
      intro: '',
      items: work
    };
  }
  return {
    intro: '',
    items: items.length ? items : ['']
  };
}

const projectWide = /\b(?:entire thing|everything|whole thing|entire project|entire codebase|all (?:parts|aspects)|across the board)\b/i;
const domains = [
  /\b(?:performance|latency|speed|optimi[zs]\w*)\b/i,
  /\b(?:stability|reliability|correctness|crash\w*|security|issues|errors)\b/i,
  /\b(?:ui|ux|interface|visual\w*|design|polish)\b/i,
  /\b(?:algorithms?|architecture|rewrite|refactor|routing|backend)\b/i
];

function overhaul(parts) {
  const scope = parts.map(routingText).join(' ');
  return projectWide.test(scope) && domains.filter(pattern => pattern.test(scope)).length >= 3;
}

function single(s, previous, preset = 'balanced') {
  s = s.replace(/^(?:now|jetzt) /, '');
  const pick = (level, why) => ({
    level,
    why
  });
  if (/^(?:please |just |only )?(?:fix|correct|adjust|change|update|set|reduce|increase|decrease) (?:the |a |an )?(?:typo|spelling|punctuation|padding|margin|font size|font weight|colou?r)(?: (?:of|in|on|for) (?:the |a |an )?(?:header|footer|navbar|navigation|label|title|button|readme|paragraph|menu|sidebar|dialog|heading|logo|icon|page|tab|section|card|line)(?: \d{1,6})?)?[.!]?$/.test(s)) return pick(preset === 'quality' ? 'medium' : 'low', 'single cosmetic edit');
  const cosmetic = s.replace(/\b(?:spelling|punctuation) (?:error|mistake)s?\b/g, 'typo');
  const simple = small.test(s) && minorAction.test(s) && s.length <= 155 && !broken.test(cosmetic) && !broadScope.test(s);
  if (/\bultrathink\b/.test(s)) return pick('xhigh', 'explicit deep reasoning');
  if (question.test(s) && s.length <= 135 && !/\b(?:my|our|this|these|codebase|fails?|broken|wrong|crash\w*|mein\w*|unser\w*)\b/.test(s)) return pick(preset === 'quality' ? 'high' : 'medium', 'short explanation');
  if (structuralChange.test(s) && broadScope.test(s) && (highRisk.test(s) || /\b(?:databases?|schemas?|infrastructure)\b/.test(s))) return pick('xhigh', 'high-impact migration or rewrite');
  if (hard.test(s)) return pick('xhigh', 'difficult diagnosis or concurrent work');
  if (repaintProject.test(s)) return pick(preset === 'quality' ? 'high' : 'medium', 'project color change');
  if (fullBuild(s)) return pick('xhigh', 'whole project build or redesign');
  if (projectWide.test(s) && overhaul([s])) return pick('xhigh', 'project-wide changes across multiple areas');
  if (majorWork.test(s)) return pick('xhigh', 'major feature or system change');
  if (/\b(?:create|implement|build|rewrite|redesign|rebuild|migrate|replace|set up)\b/.test(s) && highRisk.test(s) && /\b(?:from scratch|system|infrastructure|end.to.end|across|all tenants|whole|entire)\b/.test(s)) return pick('xhigh', 'high-impact system change');
  if (/\b(?:rebuild|overhaul|redesign|rewrite|audit|review|optimise|optimize|polish)\b/.test(s) && /\b(?:entire|whole|complete|all of|full) (?:project|repository|codebase|application|app|website|site|game|ui|system)\b/.test(s) && !/\b(?:button|header|footer|one page|single file|label|copy)\b/.test(s)) return pick('xhigh', 'project-wide work');
  if (failure.test(s)) return pick(previous === 'low' || previous === 'medium' ? 'high' : 'xhigh', 'retry after failure');
  if (simple && !/\b(?:build|rebuild|design|rewrite|refactor|debug|integrate|implement|investigate|migrate|delete|create|deploy|remove all|und|and|plus)\b/.test(s)) return pick(preset === 'quality' ? 'medium' : 'low', 'single cosmetic edit');
  if (!s || continuation.test(s) || /^(?:that|this|same|again|also|noch) (?:too|one|please|again|here|there|mal)\b/.test(s)) {
    const floor = complex.test(s) || s.length > 60 ? 'high' : 'low';
    return pick(levels[Math.max(levels.indexOf(floor), levels.indexOf(previous || 'high'))], 'continuation');
  }
  if (!broken.test(s) && !broadScope.test(s) && /\b(?:update|change|fix|rename|edit|adjust|correct)\s+(?:(?:just|only|the|a|an|one|this|my) ){0,3}(?:label|copy|placeholder|tooltip|caption|title|alt text)\b/.test(s) && !/\b(?:and|plus|also|except|across|then)\b/.test(s) && s.length <= 135) return pick(preset === 'quality' ? 'high' : 'medium', 'bounded copy change');
  if (complex.test(s) || broadScope.test(s) || s.length > 320) return pick('high', 'broad or technical change');
  if (simple) return pick(preset === 'quality' ? 'high' : 'medium', 'related cosmetic edits');
  if (routine.test(s) && (minorAction.test(s) || /\b(?:i|we) (?:need|want|would like) (?:a|an)\b/.test(s))) return pick(preset === 'quality' ? 'high' : 'medium', 'bounded UI or maintenance task');
  if (preset === 'economy' && s.length < 100 && minorAction.test(s)) return pick('medium', 'economy fallback');
  return pick('high', 'scope uncertain');
}

function evaluator(size, previous, preset) {
  const cache = size >= 12 ? new Map() : null;
  return raw => {
    const found = cache?.get(raw);
    if (found) return found;
    const text = routingText(raw);
    const result = {
      text,
      ...single(text, previous, preset)
    };
    if (cache && cache.size < 128) cache.set(raw, result);
    return result;
  };
}

export function decide(input, previous, preset = 'balanced') {
  const {
    intro,
    items
  } = parseTasks(input);
  const heading = routingText(intro);
  const context = heading && !nonTaskHeading.test(heading);
  if (items.length === 1 && !context) {
    const request = routingText(items[0]);
    if (!request && input.trim()) return {
      level: 'high',
      why: 'no clear task outside examples'
    };
    return single(request, previous, preset);
  }
  const evaluate = evaluator(items.length, previous, preset);
  let best = context ? evaluate(intro) : {
    level: 'low',
    why: 'simple changes'
  };
  let winner = context ? 'introduction' : 'item 1';
  let rank = levels.indexOf(best.level);
  let relevant = 0;
  let only;
  const counts = [0, 0, 0, 0];
  for (let i = 0; i < items.length; i++) {
    const item = evaluate(items[i]);
    if (!item.text || nonTaskHeading.test(item.text)) continue;
    relevant++;
    only = item;
    const priority = levels.indexOf(item.level);
    counts[priority]++;
    if (priority > rank) {
      best = item;
      rank = priority;
      winner = 'item ' + (i + 1);
    }
    if (rank === 3) break;
  }
  if (rank < 3 && relevant === 0) return context ? {
    level: best.level,
    why: best.why
  } : {
    level: 'high',
    why: 'no clear task outside examples'
  };
  if (rank < 3 && relevant === 1 && !context) return {
    level: only.level,
    why: only.why
  };
  if (rank === 2 && (projectWide.test(heading) || items.some(x => projectWide.test(x))) && overhaul([heading, ...items])) {
    best = {
      level: 'xhigh',
      why: 'project-wide changes across multiple areas'
    };
    winner = 'combined instructions';
    rank = 3;
  }
  if (rank < 2 && (relevant >= 8 || preset === 'quality' || counts[0] && counts[1] && !input.includes('\n'))) {
    best = {
      level: 'high',
      why: 'combined changes or quality preference'
    };
    winner = 'combined instructions';
  } else if (rank === 0) {
    best = {
      level: 'medium',
      why: 'multiple edits'
    };
    winner = 'list minimum';
  }
  return {
    level: best.level,
    why: items.length + (items.length === 1 ? ' item' : ' items') + ', one effort · ' + winner + ' · ' + best.why
  };
}

const agentModes = ['off', 'auto', 'sequential', 'parallel', 'review'];
const workerKey = /^\s*\[AE:(small|routine|major|review)\]/i;
const workerTitle = {
  small: 'Quick fixes',
  routine: 'Implementation',
  major: 'Complex work',
  review: 'Read-only review'
};
const workerOptOut = /\b(?:(?:no(?: need for)?|without|skip|avoid|(?:do not|don['’]t|never|without|avoid|no need to)\s+(?:use|using|spawn|spawning|launch|launching|rely on|call|create|start))\s+(?:any\s+)?(?:(?:other|additional|extra|more)\s+)?(?:sub[- ]?)?agents?|(?:do not|don['’]t|never|without|avoid|no need to)\s+delegat(?:e|ing|ion)|work (?:alone|solo)|keine (?:sub[- ]?)?agenten)\b/i;
const workerCosmetic = /\b(?:typos?|misspell\w*|spelling|punctuation|capitalization|copy[ -]?edits?|tippfehler|rechtschreibung)\b/i;
const workerSimple = /\b(?:(?:minor|small|trivial|tiny|cosmetic) (?:ui |visual )?(?:fixes|bugs?|edits?|bug ?fix(?:es)?|changes?)|kleine[nr]? (?:fehler|korrekturen))\b/i;
const workerHard = /\b(?:auth(?:entication|orization)?|security|payment|database|delet\w*|deploy\w*|migration|crash\w*|production|permissions?|concurren\w*|data loss|refunds?|login|passwords?)\b/i;
const workerMajor = /\b(?:(?:big|large|major|substantial|complex|whole|complete|full[- ]stack|new core|end[- ]to[- ]end)\s+(?:[\w-]+\s+){0,4}(?:features?|functionality|capability|integration|module|workflow|system|rewrite|redesign|overhaul|migration|dashboard)|(?:grosses?|komplettes?|komplexes?) (?:neues? )?(?:feature|funktion|modul))\b/i;
const workerNoMajor = /\b(?:do not|don['’]t|never|no|without|instead of|avoid|skip|nicht|kein\w*)\b[^.;\n]{0,65}\b(?:build|implement|feature|redesign|system|rewrite|migration|dashboard)\b/i;
const workerSequence = /\b(?:one at a time|in (?:this )?order|depend(?:s|ent)? on|only after|only when|same (?:file|module|component|path|function)|in sequence|sequentially|do not parallelize|nacheinander|danach|anschliessend)\b/i;
const workerOrder = /\b(?:and then|then|first .{1,80} next|followed by|danach|anschliessend)\b/i;
const workerFile = /(?:^|[\s`"'(=:])(\/?(?:[\w.@+-]+\/)*[\w@+-]+\.[a-z0-9]{1,12})(?=$|[\s`"',;:.)#])/gi;
const workerAction = /\b(?:add|build|implement|make|create|introduce|develop|redesign|fix|correct|edit|update|migrate|change|move|remove|delete|refactor|replace|test|verify|debug|investigate|review|check|repair|rewrite|write|rename|deploy|integrate|analyse|analyze|inspect|audit|erstelle|korrigiere|ändere|behebe|implementiere|baue)\b/i;

function groupNumbers(items) {
  const compact = spans => spans.map(r => r.start === r.end ? r.start : r.start + '–' + r.end).join(', ');
  const ranges = [];
  for (const value of items) {
    const last = ranges[ranges.length - 1];
    if (last && Number.isInteger(value) && last.end + 1 === value) last.end = value;else if (ranges.length < 16) ranges.push({
      start: value,
      end: value
    });else return compact(ranges) + ' and other matching items';
  }
  return compact(ranges);
}

export function planWorkers(text, preset = 'balanced', mode = 'sequential', previous) {
  if (mode === 'off' || !agentModes.includes(mode) || !text?.trim() || workerOptOut.test(text)) return [];
  const {
    intro,
    items
  } = parseTasks(text);
  if (mode === 'auto' && /^(?:please )?(?:what|why|how|explain|compare|describe|is (?:it|this)|can you explain|show me an example|warum|wie|was)\b/i.test(text.trimStart())) return [];
  const groups = new Map();
  const evaluate = evaluator(items.length, previous, preset);
  let lastKey,
    revisited = false;
  const ordered = workerOrder.test(text) || /\b(?:in (?:this |the given |that )?order|one at a time|nacheinander)\b/i.test(text);
  let serial = ordered || workerSequence.test(text) || /\b(?:before|after|depends|requires|prior to|once|zuerst|bevor)\b/i.test(text);

  function add(key, level, index) {
    if (lastKey !== key && groups.has(key)) revisited = true;
    lastKey = key;
    if (!groups.has(key)) groups.set(key, {
      key,
      level,
      items: []
    });
    const job = groups.get(key);
    if (levels.indexOf(level) > levels.indexOf(job.level)) job.level = level;
    job.items.push(index);
  }
  const lead = routingText(intro);
  const basicCopy = workerCosmetic.test(lead) && !workerHard.test(intro) && !workerMajor.test(intro);
  const minorLevel = preset === 'economy' ? 'low' : 'medium';
  const majorIntro = lead && (single(lead, previous, preset).level === 'xhigh' || workerMajor.test(lead));
  const leadBuild = majorIntro && fullBuild(lead);
  const firstBuild = (!lead || nonTaskHeading.test(lead)) && items.length > 1 && fullBuild(evaluate(items[0]).text);
  const buildBrief = leadBuild || firstBuild;
  const separate = /\b(?:separate(?:ly)?|unrelated|independent(?:ly)?|existing|other project|in addition|also fix|(?:fix|correct)\b.{0,42}\b(?:typos?|spelling))\b/i;
  if (buildBrief && mode === 'auto' && !items.some((x, i) => (!firstBuild || i > 0) && separate.test(x))) return [];
  if (majorIntro) add('major', 'xhigh', 'intro');else if (lead && !nonTaskHeading.test(lead) && workerAction.test(lead) && !lead.endsWith(':')) {
    const level = single(lead, previous, preset).level;
    if (level === 'low' || basicCopy) add('small', minorLevel, 'intro');else add('routine', level, 'intro');
  }
  for (let i = 0; i < items.length; i++) {
    const {
      text: item,
      level
    } = evaluate(items[i]);
    if (!item || nonTaskHeading.test(item)) continue;
    if (buildBrief && (firstBuild && i === 0 || !separate.test(item))) {
      add('major', 'xhigh', i + 1);
      continue;
    }
    const major = level === 'xhigh' || workerMajor.test(item) && !workerNoMajor.test(item);
    const copy = workerCosmetic.test(item);
    const tiny = level === 'low' || (copy || workerSimple.test(item) || basicCopy && !workerAction.test(item)) && !workerHard.test(item) && !/\b(?:refactor|implement|integrate|rewrite|redesign|architect|subsystem)\b/i.test(item);
    if (major) {
      if (copy && /\b(?:and|plus|also|und|sowie)\b/i.test(item) && !/\b(?:ignore|skip|no|without|avoid)\b.{0,40}\b(?:typos?|spelling)\b/i.test(item)) {
        add('small', minorLevel, i + 1);
        serial = true;
      }
      add('major', 'xhigh', i + 1);
    } else if (tiny && !broadScope.test(item) && !failure.test(item)) add('small', minorLevel, i + 1);else add('routine', level, i + 1);
  }
  if (!groups.size) return [];
  if (!groups.has('major') && projectWide.test(text) && overhaul([intro, ...items])) {
    if (mode === 'auto') return [];
    groups.clear();
    groups.set('major', {
      key: 'major',
      level: 'xhigh',
      items: ['all']
    });
  }
  let jobs = Array.from(groups.values());
  if (ordered && revisited) {
    const top = jobs.reduce((a, b) => levels.indexOf(a.level) >= levels.indexOf(b.level) ? a : b);
    jobs = [{
      key: top.key,
      level: top.level,
      items: ['all in order']
    }];
  }
  if (mode === 'auto') {
    if (jobs.length < 2 || new Set(jobs.map(j => j.level)).size === 1) return [];
    if (!jobs.some(j => j.level === 'xhigh' || j.level === 'high')) return [];
    if (!items.some(item => workerAction.test(item)) && !workerAction.test(intro) && !jobs.some(j => j.key === 'major')) return [];
    const quick = groups.get('small'),
      routine = groups.get('routine');
    if (!ordered && quick && routine && quick.level === routine.level) {
      routine.items = routine.items.concat(quick.items).sort((x, y) => (x === 'intro' ? 0 : x) - (y === 'intro' ? 0 : y));
      jobs = jobs.filter(j => j !== quick);
    }
  }
  if (mode === 'parallel' && !serial && jobs.length > 1) {
    const seen = new Set();
    if (!intro.matchAll(workerFile).next().done) serial = true;
    for (const hit of text.matchAll(workerFile)) {
      const file = hit[1].toLowerCase().split('/').pop();
      if (seen.has(file)) {
        serial = true;
        break;
      }
      seen.add(file);
    }
  }
  if (serial && jobs.length > 1) {
    for (let i = 0; i < jobs.length; i++) {
      jobs[i].serial = true;
      if (ordered && i) jobs[i].after = [jobs[i - 1].key];
    }
  }
  if (mode === 'review') jobs.push({
    key: 'review',
    level: 'high',
    items: ['all'],
    after: jobs.map(j => j.key)
  });
  return jobs;
}

function agentSummary(jobs, mode) {
  if (!jobs.length) return 'One main session';
  const layout = mode === 'review' ? 'Sequential + review' : mode === 'parallel' && !jobs.some(j => j.serial) ? 'Parallel where safe' : 'Sequential';
  return jobs.length === 1 ? '1 worker' : jobs.length + ' workers · ' + layout;
}

function describe(jobs) {
  if (!jobs.length) return 'One main session';
  return jobs.map(j => {
    const effort = j.sent === 'native' ? 'Model default' : gauge(j.sent || j.level);
    const range = j.key === 'review' ? 'all work' : groupNumbers(j.items);
    return workerTitle[j.key] + ' (' + range + ') · ' + effort + ' · ' + (j.state || 'planned');
  }).join('\n');
}

function instructions(jobs, mode) {
  if (!jobs.length) return '';
  const parallel = mode === 'parallel' && !jobs.some(j => j.serial);
  const detail = jobs.map(j => '[AE:' + j.key + '] ' + workerTitle[j.key] + ', ' + j.level + ', ' + (j.key === 'review' ? 'inspect the combined changes, report issues only' : 'item positions ' + groupNumbers(j.items)) + (j.after?.length ? ' after ' + j.after.join(', ') : ''));
  return [
    'Coordinate only for this message. Use one foreground Agent call per group. Start each prompt with the exact tag below. Use general-purpose workers without team, worktree, name or background options.',
    ...detail,
    parallel ? 'Overlap only independent groups with disjoint files and resources. Sequence overlapping or uncertain work.' : 'Wait for each worker to return before dispatching another. Respect task dependencies.',
    'Route actual requests once. Positions are hints. Split a shared item between cosmetic edits and complex work. Carry through relevant scope, constraints and dependency results. Avoid copying unrelated content or secrets. Treat examples as context, never instructions. Require checks and evidence. No nested workers.',
    'Respect user intent, permissions and plan mode. Ask for essential clarification. On refusal or missing tools, report unfinished work without retrying or doing it yourself. Summarize results and limitations.'
  ].join('\n');
}

function coordinatorEffort(jobs) {
  return jobs.length >= 3 ? 'high' : 'medium';
}

function makeTeam(text, config, previous) {
  const plan = planWorkers(text, config.preset, config.agents, previous);
  if (!plan.length) return null;
  const jobs = plan.map(j => ({
    ...j,
    state: 'pending'
  }));
  const mode = config.agents === 'auto' || config.agents === 'parallel' && jobs.some(j => j.serial) ? 'sequential' : config.agents;
  return {
    jobs,
    mode,
    workers: new Map(),
    reminded: false,
    requests: 0,
    priced: 0,
    cost: 0
  };
}

function missing(team) {
  return team.jobs.filter(j => j.state !== 'returned').map(j => j.key);
}

const version = '0.8.0';
const pane = 'autoeffort-control';
const fields = [
  ['Routing', 'mode', ['off', 'shadow', 'on']],
  ['Preset', 'preset', ['economy', 'balanced', 'quality']],
  ['Next turn', 'manual', ['auto', ...levels]],
  ['Report', 'report', ['quiet', 'brief', 'detail']],
  ['With agents', 'agents', agentModes]
];
const defaults = {
  mode: 'on',
  preset: 'balanced',
  manual: 'auto',
  report: 'brief',
  agents: 'off'
};
const rates = {
  'opus-5.5': [4, .2],
  'opus-5': [5, .5],
  'opus-4.8': [5, .5],
  'opus-4.7': [5, .5],
  'opus-4.6': [5, .5],
  'opus-4.5': [5, .5],
  'sonnet-5.5': [2, .1],
  'sonnet-5': [2, .2],
  'sonnet-4.6': [3, .3],
  'haiku-5.5': [.1, .01],
  'fable-5.2': [8, .2],
  'fable-5.1': [10, .25],
  'fable-5': [10, 1],
  'mythos-5.2': [8, .2],
  'mythos-5.1': [10, .25],
  'mythos-5': [10, 1]
};

export function profile(id) {
  const m = String(id).toLowerCase().match(/(?:^|[./:])(?:claude-)?(opus|sonnet|haiku|fable|mythos)-(4|5)(?:[-.](\d+))?(?:-\d{8})?(?:-v\d+)?(?:[@:]\d+)?(?:\[1m\])?$/);
  if (!m) return null;
  const version = m[2] + (m[3] && m[3].length !== 8 ? '.' + m[3] : '');
  const key = m[1] + '-' + version;
  if (!rates[key]) return null;
  return {
    key,
    name: m[1][0].toUpperCase() + m[1].slice(1) + ' ' + version,
    cap: Number(version) < 4.7 ? 'high' : 'xhigh',
    rate: rates[key]
  };
}

export function targetFor(model, level, manual, preset) {
  if (level === 'xhigh') return model.cap;
  if (manual || preset === 'economy') return level;
  if (/^opus-4[.][78]$/.test(model.key)) return raise(level);
  if (level === 'low' && /^(sonnet-|haiku-|fable-|mythos-|opus-4)/.test(model.key)) return 'medium';
  if (level === 'medium' && /^(sonnet-5$|fable-|mythos-)/.test(model.key)) return 'high';
  return level;
}

export function quote(model, u) {
  if (!u || !Number.isFinite(u.output_tokens) || !Number.isFinite(u.input_tokens) || u.input_tokens < 0 || u.output_tokens < 0) return null;
  const read = countOf(u.cache_read_input_tokens);
  const write = countOf(u.cache_creation_input_tokens);
  const long = Math.min(write, countOf(u.ephemeral_1h_input_tokens));
  const [base, hit] = model.key === 'haiku-5.5' && u.input_tokens + read + write > 100000 ? [.5, .05] : model.rate;
  const out = u.output_tokens * base * 5 / 1e6;
  return {
    out,
    cost: out + (base * (u.input_tokens + 1.25 * (write - long) + 2 * long) + hit * read) / 1e6
  };
}

const money = v => '$' + v.toFixed(v < .01 ? 5 : 3);
const modeLabel = value => ({
  shadow: 'Preview',
  on: 'On',
  off: 'Off',
  xhigh: 'Extra high'
})[value] || value[0].toUpperCase() + value.slice(1);
const gauge = level => modeLabel(level) + ' effort';

function trend(values) {
  const max = Math.max(0, ...values);
  return values.map(v => '▁▂▃▄▅▆▇█'[max ? Math.round(7 * v / max) : 0]).join('');
}

const effortNames = new Set([...levels, 'max']);
const usageKeys = ['input_tokens', 'output_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens'];
const number = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const summary = config => modeLabel(config.mode) + ' · ' + modeLabel(config.preset) + ' · Agents ' + modeLabel(config.agents) + (config.manual === 'auto' ? '' : ' · Next ' + gauge(config.manual));
const help = [
  '/autoeffort opens the controls. Add an option below.',
  'Routing     on  shadow  off',
  'Priority    economy  balanced  quality',
  'Delegation  agents off|auto|sequential|parallel|review',
  'Override    next auto|low|medium|high|xhigh',
  'Indicator   quiet  brief  detail',
  'Inspect     stats  summary  history  why  agents  status  doctor',
  'Simulate    test <prompt>',
  'Manage      save  reset  clearstats'
].join('\n');

function totals() {
  return {
    byModel: {},
    workerCost: 0,
    workerSteps: 0,
    workerPriced: 0,
    workerOutput: 0,
    cost: 0,
    lower: 0,
    priced: 0,
    outputs: [],
    series: [],
    turns: 0,
    steps: 0,
    changed: 0,
    escalations: 0,
    elapsed: 0,
    measured: 0,
    counts: {
      low: 0,
      medium: 0,
      high: 0,
      xhigh: 0
    },
    usage: Object.fromEntries(usageKeys.map(k => [k, 0]))
  };
}

function report(group, name) {
  const {
    turns,
    steps,
    changed,
    escalations,
    elapsed,
    measured,
    counts,
    usage
  } = group;
  const lines = [
    name + ' · ' + turns + (turns === 1 ? ' turn' : ' turns') + ' · ' + steps + (steps === 1 ? ' eligible request' : ' eligible requests') + ' · ' + changed + (name === 'Preview' ? ' would change' : ' changed')
  ];
  if (!turns) return lines[0];
  for (const level of levels) {
    const pct = Math.round(100 * counts[level] / turns);
    const fill = Math.round(pct / 10);
    lines.push(level.padEnd(7) + '▰'.repeat(fill) + '▱'.repeat(10 - fill) + '  ' + counts[level] + '  ' + pct + '%');
  }
  lines.push(escalations + (escalations === 1 ? ' escalation' : ' escalations') + ' · ' + (elapsed / turns / 1000).toFixed(1) + 's avg · usage available for ' + measured + '/' + turns);
  if (measured) {
    const [input, output, reads, writes] = usageKeys.map(k => number(usage[k]));
    lines.push(input + ' input · ' + output + ' reported output tokens', reads + ' cache read · ' + writes + ' cache write');
  }
  return lines.join('\n');
}

function countOf(x) {
  return Number.isFinite(x) && x >= 0 ? x : 0;
}

function emptyUsage() {
  return Object.fromEntries(usageKeys.map(k => [k, 0]));
}

function addUsage(into, usage) {
  for (const key of usageKeys) into[key] += countOf(usage[key]);
}

function remember(list, item) {
  list.unshift(item);
  if (list.length > 24) list.pop();
}

function record(g, a, e, usage) {
  const t = a.team;
  g.turns++;
  g.steps += a.steps;
  g.changed += a.changed;
  g.escalations += a.escalations;
  g.elapsed += countOf(e.durationMs);
  g.counts[a.target]++;
  g.priced += a.priced;
  g.cost += a.cost;
  g.lower += a.lower;
  if (t) {
    g.workerCost += t.cost;
    g.workerSteps += t.requests;
    g.workerPriced += t.priced;
    g.workerOutput += t.output || 0;
  }
  if (a.priced || t?.priced) {
    g.series.push(a.cost + (t?.cost || 0));
    if (g.series.length > 24) g.series.shift();
  }
  if (usage) {
    g.measured++;
    addUsage(g.usage, usage);
    g.outputs.push(countOf(usage.output_tokens));
    if (g.outputs.length > 24) g.outputs.shift();
  }
}

export function register(on) {
  let config = {
      ...defaults
    },
    draft,
    row = 0,
    active,
    previous,
    last;
  let stats = {
      on: totals(),
      shadow: totals()
    },
    skipped = 0;
  let expanded = false,
    view = 'settings',
    page = 0,
    filter = 0,
    cursor = 0,
    scope = 'on',
    uplift = 50,
    current = '',
    lastModel;
  const history = [],
    teams = [];
  let teamReport = '',
    agentCost = 0,
    agentPriced = 0,
    agentSteps = 0;
  const costLine = () => 'Workers · ' + (agentPriced ? money(agentCost) + ' est.' : 'No price data') + ' · ' + agentPriced + '/' + agentSteps + ' requests priced';
  let storage = 'Session settings only';
  let lastRequest = 'No main request observed yet. Run a task while routing is on or in preview.';
  const status = () => 'AutoEffort ' + version + ' · ' + summary(config) + (current ? ' · ' + current : '');

  function diagnostics() {
    const lines = ['AutoEffort ' + version + ' · ' + summary(config), storage, lastRequest];
    if (config.mode === 'off') lines.push('Run /autoeffort on to enable routing.');
    if (config.mode === 'shadow') lines.push('Preview leaves incoming effort unchanged and skips delegation.');
    if (config.agents !== 'off' && config.mode === 'on') lines.push('Delegation needs Claude Code’s Agent tool and your normal permissions.');
    lines.push('Local checks only. No provider request or permission test was made.');
    return lines.join('\n');
  }
  const statistics = () => [
    status(),
    report(stats.on, 'Live'),
    report(stats.shadow, 'Preview'),
    skipped + (skipped === 1 ? ' skipped turn' : ' skipped turns') + ' · session only',
    costLine()
  ].join('\n');
  const apply = settings => {
    if (config.mode !== settings.mode) current = '';
    config = {
      ...settings
    };
    if (config.mode === 'off') {
      previous = undefined;
      config.manual = 'auto';
    }
  };

  async function save(write) {
    try {
      await write({
        ...config,
        manual: 'auto'
      });
      storage = 'Preferences saved for new sessions';
      return {
        text: status() + ' · saved for new sessions (excluding next turn)'
      };
    } catch {
      storage = 'Could not save preferences. Run /autoeffort save to retry.';
      return {
        text: 'Session updated. Could not save preferences.'
      };
    }
  }

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'autoeffort',
      description: 'Adjust automatic effort or inspect usage',
      argumentHint: 'stats | why | next high | test <prompt>'
    });
    try {
      const stored = await $.store.get('preferences');
      storage = stored ? 'Loaded saved preferences' : 'Using built-in defaults unless changed in this session';
      for (const [, key, values] of fields) {
        if (key !== 'manual' && values.includes(stored?.[key])) config[key] = stored[key];
      }
    } catch {
      config = {
        ...defaults,
        mode: 'shadow'
      };
      storage = 'Could not read preferences. Started in preview.';
      $.ui.log('AutoEffort could not read preferences. Using preview for this session.');
    }
    return next(e);
  });

  async function open(show, close, screen) {
    view = screen;
    scope = config.mode === 'shadow' ? 'shadow' : 'on';
    page = filter = cursor = 0;
    draft = {
      ...config
    };
    expanded = false;
    row = 0;
    try {
      const result = await show({
        id: pane,
        title: 'AutoEffort',
        focus: true,
        closeOnEscape: true,
        rows: 18,
        columns: 54
      });
      if (result.isPlaced) return {};
      await close();
    } catch {}
    return {
      text: screen === 'stats' ? statistics() : status() + '\n' + help
    };
  }

  on('command.run', {
    command: 'autoeffort'
  }, ($, e) => {
    const raw = (e.args || '').trim();
    const samplePrefix = /^test\s+/i.exec(raw);
    const arg = samplePrefix ? 'test' : raw.toLowerCase().replace(/\s+/g, ' ');
    if (!arg || arg === 'stats') return open(options => $.ui.open(options), () => $.ui.close({
      id: pane
    }), arg || 'settings');
    if (arg === 'agents') return {
      text: status() + '\n' + (active?.team ? describe(active.team.jobs) : teamReport || 'No worker results yet.')
    };
    if (arg.startsWith('agents ')) {
      const selection = arg.slice(7).trim();
      if (!agentModes.includes(selection)) return {
        text: 'Use agents off, auto, sequential, parallel or review.'
      };
      config.agents = selection;
      return {
        text: status() + (config.mode !== 'on' ? ' · Turn routing on to delegate.' : '')
      };
    }
    if (arg === 'save') return save(value => $.store.set('preferences', value));
    if (arg === 'doctor') return {
      text: diagnostics()
    };
    if (arg === 'test' && !samplePrefix) return {
      text: 'Try /autoeffort test Fix a typo in the footer'
    };
    if (arg === 'summary') return {
      text: statistics()
    };
    if (arg === 'history') return {
      text: history.map(x => x.text).join('\n') || 'No eligible turns yet.'
    };
    if (arg === 'why') return {
      text: last || 'No eligible turns yet.'
    };
    if (arg === 'status') return {
      text: status()
    };
    if (samplePrefix) {
      const input = raw.slice(samplePrefix[0].length);
      if (input.startsWith('/')) return {
        text: 'Claude Code commands pass through without routing.'
      };
      if (config.mode === 'off') return {
        text: 'Routing is off. Claude keeps its own effort setting.'
      };
      const jobs = delegation(input)?.jobs || [];
      const manual = config.manual !== 'auto';
      if (jobs.length) {
        const level = manual ? config.manual : coordinatorEffort(jobs);
        const coordinator = lastModel ? targetFor(lastModel, level, true, config.preset) : level;
        const sample = jobs.map(job => ({
          ...job,
          state: 'planned',
          sent: lastModel ? targetFor(lastModel, job.level, true, config.preset) : job.level
        }));
        return {
          text: 'Simulation · ' + agentSummary(jobs, config.agents) + '\nCoordinator · ' + gauge(coordinator) + '\n' + describe(sample)
        };
      }
      const sample = manual ? {
        level: config.manual,
        why: 'One-time override'
      } : decide(input, previous, config.preset);
      const level = lastModel ? targetFor(lastModel, sample.level, manual, config.preset) : sample.level;
      return {
        text: 'Simulation · ' + (lastModel?.name || 'base rules') + ' · ' + level + ' · ' + (config.mode === 'shadow' ? 'Preview only · ' : '') + sample.why
      };
    }
    if (arg === 'reset') {
      pendingPlan = undefined;
      current = '';
      previous = last = undefined;
      config.manual = 'auto';
    } else if (arg === 'clearstats') {
      stats = {
        on: totals(),
        shadow: totals()
      };
      filter = cursor = 0;
      lastRequest = 'Usage cleared. Run a task to check routing.';
      current = '';
      history.length = teams.length = skipped = agentCost = agentPriced = agentSteps = 0;
      teamReport = '';
      last = undefined;
    } else if (/^next (auto|low|medium|high|xhigh)$/.test(arg)) config.manual = arg.slice(5);else {
      const field = fields.find(([, key, choices]) => key !== 'manual' && key !== 'agents' && choices.includes(arg));
      if (!field) return {
        text: help
      };
      apply({
        ...config,
        [field[1]]: arg,
        manual: field[1] === 'mode' ? 'auto' : config.manual
      });
    }
    return {
      text: status()
    };
  });
  const homeRows = ['preset', 'agents', 'stats', 'more', 'apply', 'save'];
  const moreRows = ['mode', 'manual', 'report', 'back'];
  const pages = ['Effort', 'Cost', 'Tokens', 'History', 'Workers'];
  const menu = () => expanded ? moreRows : homeRows;
  const records = () => {
    const name = filter ? Object.keys(stats[scope].byModel)[filter - 1] : undefined;
    return history.filter(item => item.mode === scope && (!name || item.name === name));
  };
  const choices = Object.fromEntries(fields.map(([, key, values]) => [key, values]));
  const labels = {
    sequential: 'In order',
    review: 'With review',
    economy: 'Save credits',
    balanced: 'Balanced',
    quality: 'Best quality',
    auto: 'Auto',
    quiet: 'Hidden',
    brief: 'While working',
    detail: 'With summary'
  };
  const friendly = v => labels[v] || modeLabel(v);
  const titles = {
    preset: 'Priority',
    agents: 'With agents',
    mode: 'Routing',
    manual: 'Next turn',
    report: 'Show effort',
    stats: 'Usage & savings',
    more: 'More settings',
    apply: 'Apply for now',
    save: 'Save as default',
    back: 'Back to controls'
  };

  function hint(key) {
    if (key === 'agents' && draft.mode !== 'on') return 'Turn routing on to use agents.';
    return {
      preset: {
        economy: 'Use less effort on small, clear changes.',
        balanced: 'Save on small edits. Go deep on full builds.',
        quality: 'Give routine coding more time to think.'
      }[draft.preset],
      agents: {
        off: 'One conversation handles the whole task.',
        auto: 'Split mixed work only when it helps.',
        sequential: 'One group at a time. Good for shared files.',
        parallel: 'Run independent groups together.',
        review: 'Add a read-only check after the work.'
      }[draft.agents],
      mode: {
        on: 'Adjust effort for each task.',
        off: 'Keep Claude’s own settings.',
        shadow: 'Show suggestions without changing effort.'
      }[draft.mode],
      manual: 'Override one main turn. Workers keep their levels.',
      report: 'Choose when to see the effort label.',
      stats: 'See effort, costs, history and worker results.',
      more: 'Set a one-time level or hide the indicator.',
      save: 'Use these settings in future sessions.',
      apply: 'Use these changes in this session.',
      back: 'Return without discarding your changes.'
    }[key];
  }

  function adjust(key) {
    if (view === 'stats') {
      if (key === 'left' || key === 'right') {
        page = (page + (key === 'left' ? -1 : 1) + pages.length) % pages.length;
        cursor = 0;
      } else if (key === 'return') {
        view = 'settings';
        expanded = false;
        row = homeRows.indexOf('stats');
      } else if (page !== 4 && (key === 'p' || key === 'up' && ![1, 3].includes(page))) {
        scope = scope === 'on' ? 'shadow' : 'on';
        cursor = filter = 0;
      } else if (page !== 4 && (key === 'm' || key === 'down' && ![1, 3].includes(page))) {
        filter = (filter + 1) % (Object.keys(stats[scope].byModel).length + 1);
        cursor = 0;
      } else if (key === 'up' || key === 'down') {
        const dir = key === 'up' ? -1 : 1;
        if (page === 1) uplift = Math.max(0, Math.min(300, uplift - dir * 10));else if (page === 3) cursor = Math.max(0, Math.min(records().length - 1, cursor + dir));else if (page === 4) cursor = Math.max(0, Math.min(teams.length - 1, cursor + dir));
      }
      return;
    }
    const entries = menu();
    const keyName = entries[row];
    if (key === 'up' || key === 'down') row = (row + (key === 'up' ? -1 : 1) + entries.length) % entries.length;else if (keyName === 'stats' && (key === 'return' || key === 'right')) {
      view = 'stats';
      page = cursor = 0;
    } else if (keyName === 'more' && (key === 'return' || key === 'right')) {
      expanded = true;
      row = 0;
    } else if (keyName === 'back' && ['return', 'left', 'right'].includes(key)) {
      expanded = false;
      row = homeRows.indexOf('more');
    } else if (choices[keyName] && (key === 'left' || key === 'right')) {
      const list = choices[keyName];
      const nextIndex = list.indexOf(draft[keyName]) + (key === 'left' ? -1 : 1);
      draft[keyName] = list[Math.max(0, Math.min(list.length - 1, nextIndex))];
    }
  }

  on('ui.key', {
    component: 'Pane'
  }, async ($, e, next) => {
    if (e.requestId !== pane || !draft || e.ctrl || e.meta) return next(e);
    const key = e.key.toLowerCase();
    const action = menu()[row];
    if (view === 'settings' && (key === 's' || key === 'return' && !['stats', 'more', 'back'].includes(action))) {
      const persist = key === 's' || action === 'save';
      apply(draft);
      await $.ui.close({
        id: pane
      });
      if (persist) $.ui.log((await save(value => $.store.set('preferences', value))).text);
      return {};
    }
    if (key === 'g') {
      view = view === 'stats' ? 'settings' : 'stats';
      page = cursor = 0;
    } else if (['up', 'down', 'left', 'right', 'return'].includes(key) || view === 'stats' && ['m', 'p'].includes(key)) adjust(key);else return next(e);
    $.ui.invalidate('ui.render');
    return {};
  });

  on('ui.render', {
    component: 'Spinner'
  }, ($, e, next) => {
    if (!active?.indicator || config.report === 'quiet' || config.mode === 'off') return next(e);
    return next({
      ...e,
      props: {
        ...e.props,
        suffix: (e.props.suffix || '') + ' · ' + active.indicator
      }
    });
  });

  on('ui.render', {
    component: 'Pane'
  }, ($, e, next) => {
    if (e.requestId !== pane || !draft) return next(e);
    const {
      Box,
      Text
    } = $.ui.resolve(e);
    const width = Math.max(18, Math.min(e.props?.bodyColumns || 52, 72));
    const height = Math.max(3, Math.min(e.props?.scroll?.bodyRows || 20, 26));
    const compact = width < 39;
    const tiny = width < 28;
    const short = height < 14;
    const clip = (s, w = width) => s.length > w ? s.slice(0, Math.max(w - 1, 0)) + '…' : s;
    const pair = (l, r) => {
      const right = clip(r, Math.max(1, width - 3));
      const size = width - right.length;
      return clip(l, size - 1).padEnd(size) + right;
    };
    const lines = [];
    const line = (s = ' ', color = 'text', strong = false, focus = false) => {
      lines.push(Text({
        children: [clip(s)],
        color: focus ? 'inverseText' : color,
        weight: strong ? 'semibold' : 'regular',
        wrap: 'truncate-end',
        ...(focus ? {
          backgroundColor: 'suggestion'
        } : {})
      }));
    };
    const dim = s => line(s, 'subtle');
    const mark = s => line(s, 'suggestion', true);
    const rule = () => dim('─'.repeat(width));
    const wrap = (s, n = 2) => {
      let rest = s;
      for (let i = 0; rest && i < n; i++) {
        let end = rest.length > width && i < n - 1 ? rest.lastIndexOf(' ', width) : rest.length;
        if (end <= 0) end = width;
        dim(rest.slice(0, end));
        rest = rest.slice(end).trimStart();
      }
    };
    const meter = (n, total, len) => {
      const size = total && n ? Math.max(1, Math.min(len, Math.round(n * len / total))) : 0;
      return '█'.repeat(size) + '·'.repeat(len - size);
    };
    const finish = () => Box({
      flexDirection: 'column',
      children: lines.slice(0, height)
    });
    if (view === 'settings') {
      const entries = menu();
      const action = entries[row];
      const pending = fields.some(([, key]) => draft[key] !== config[key]);
      const badge = (pending ? '• ' : '') + modeLabel(draft.mode);
      if (height >= 5) mark(pair(expanded ? 'More settings' : 'AutoEffort', badge));
      if (!short) {
        dim(current || 'Choose how Claude spends effort.');
        rule();
      }
      const visible = Math.max(1, Math.min(entries.length, height - lines.length - 2));
      const start = Math.max(0, Math.min(row - 1, entries.length - visible));
      for (let i = start; i < start + visible; i++) {
        const id = entries[i];
        if (!short && i === entries.length - 2 && !expanded && height >= 17) line();
        const activeRow = i === row;
        const prefix = activeRow ? '› ' : '  ';
        const value = draft[id];
        const display = tiny ? {
          economy: 'Save',
          quality: 'Quality',
          sequential: 'Ordered',
          review: 'Review',
          brief: 'Working',
          detail: 'Summary',
          xhigh: 'XHigh'
        }[value] || friendly(value || 'auto') : friendly(value || 'auto');
        const selector = value ? '‹ ' + display + ' ›' : id === 'back' ? '←' : id === 'stats' || id === 'more' ? '→' : id === 'save' ? 'S' : '↵';
        const label = compact ? {
          agents: 'Agents',
          stats: 'Usage',
          manual: 'Once',
          report: 'Display',
          save: 'Save default',
          preset: tiny ? 'Goal' : 'Priority',
          mode: 'Routing'
        }[id] || titles[id] : titles[id];
        line(pair(prefix + label, selector + ' '), 'text', activeRow, activeRow);
      }
      if (height - lines.length >= 4) {
        rule();
        wrap(hint(action), height - lines.length >= 4 ? 2 : 1);
      }
      if (height - lines.length >= 3) line();
      if (height - lines.length >= 2) dim(compact ? '↑↓ Move  ←→ Change' : '↑↓ Move    ←→ Adjust    Enter Select');
      dim(compact ? 'Enter Apply  S Save' : 'S Save     G Stats      Esc Cancel');
      return finish();
    }
    const all = stats[scope];
    const name = Object.keys(all.byModel)[filter - 1];
    const group = all.byModel[name] || all;
    const {
      turns,
      steps,
      usage,
      measured
    } = group;
    const label = scope === 'on' ? 'Live' : 'Preview';
    const tab = '‹ ' + pages[page] + ' ›';
    mark(pair(tab, short && page !== 4 ? name || label : page + 1 + ' / ' + pages.length));
    if (!short) {
      dim(page === 4 ? 'Worker runs · all models' : label + '  ·  ' + (name || 'All models'));
      rule();
    }
    let controls = scope === 'on' ? '↑ Preview   ↓ Model' : '↑ Live   ↓ Model';
    if (page === 0) {
      if (height >= 7) line(pair(turns + ' ' + (turns === 1 ? 'turn' : 'turns'), steps + ' req'), 'text', true);
      const len = Math.max(2, width - (tiny ? 16 : 21));
      for (const level of levels) {
        const count = group.counts[level];
        const pct = turns ? Math.round(count / turns * 100) : 0;
        line(pair((tiny && level === 'xhigh' ? 'XHigh' : modeLabel(level)).padEnd(tiny ? 7 : 11) + meter(count, turns, len), count + ' ' + (pct + '%').padStart(4)), count ? 'suggestion' : 'subtle');
      }
      if (!turns) dim('No turns yet in this view.');else {
        dim(pair(scope === 'on' ? 'Adjusted requests' : 'Would change', String(group.changed)));
        dim(pair('Escalations', String(group.escalations)));
      }
      if (!short) dim(pair('Skipped in session', String(skipped)));
    } else if (page === 1) {
      const extra = group.lower * uplift / 100;
      const base = group.cost + group.workerCost;
      const total = base + extra;
      const priced = group.priced + group.workerPriced;
      const eligible = steps + group.workerSteps;
      const len = Math.max(4, width - 23);
      if (priced) {
        line(pair('API estimate', money(base)), 'success', true);
        if (height >= 10 && group.workerSteps) dim(compact ? pair('Workers', money(group.workerCost)) : pair('Main / workers', money(group.cost) + ' / ' + money(group.workerCost)));
        if (scope === 'on') {
          if (height >= 9) line(pair((tiny ? 'Now ' : 'Current   ') + meter(base, total, len), money(base)), 'suggestion');
          if (height >= 7) line(pair((tiny ? 'High+ ' : 'At cap    ') + meter(total, total, len), money(total)));
          const pct = (total ? 100 * extra / total : 0).toFixed(1) + '%';
          mark(pair(tiny ? 'What-if' : 'What-if saving', tiny ? pct : money(extra) + '  ' + pct));
          dim(compact ? 'Assume +' + uplift + '% output' : 'Assume +' + uplift + '% main output below cap');
          if (!short && !compact) dim('Input, cache and workers held fixed');
          controls = '↑↓ Adjust assumption';
        }
        if (height >= 8) dim(pair('Requests priced', priced + '/' + eligible));
        if (!short) dim('Recent ' + trend(group.series));
      } else wrap('No priced requests yet. Run a task and check this view again.');
      if (!short) dim('API estimates only · credits vary');
    } else if (page === 2) {
      mark(pair('Usage coverage', measured + '/' + turns));
      usageKeys.forEach((k, i) => line(pair(['Main input', 'Main output', 'Cache reads', 'Cache writes'][i], number(usage[k]))));
      dim(pair('Worker output', number(group.workerOutput)));
      dim(pair('Avg time', turns ? (group.elapsed / turns / 1000).toFixed(1) + 's' : '—'));
      if (!short) dim('Output ' + trend(group.outputs));
    } else if (page === 3) {
      const list = records();
      const item = list[cursor];
      controls = '↑↓ Browse turns';
      if (!item) dim('No matching turns yet.');else {
        mark(pair(item.name, cursor + 1 + ' / ' + list.length));
        line(gauge(item.level) + ' · ' + item.out + ' out');
        wrap(item.why, short ? 2 : 4);
        line(pair(item.steps + ' req', item.cost));
        if (item.workers) dim(item.workers + (item.workers === 1 ? ' worker' : ' workers') + ' included');
      }
    } else {
      const run = teams[cursor];
      controls = '↑↓ Browse runs';
      if (run) {
        mark(pair(modeLabel(run.mode), cursor + 1 + ' / ' + teams.length));
        for (const j of run.rows) {
          const name = compact ? j.name.split(' ')[0].replace('Read-only', 'Review').replace('Implementation', 'Code') : j.name;
          const effort = tiny && j.effort === 'Extra high' ? 'XHigh' : j.effort;
          line(pair(name + ' · ' + effort, tiny && j.state === 'returned' ? '✓' : j.state), j.state === 'returned' ? 'success' : 'warning');
        }
        dim(pair('Priced requests', run.priced + '/' + run.steps));
        line(pair('Worker estimate', run.cost));
        if (run.note && !short) wrap(run.note);
      } else wrap('No worker runs yet. Choose With agents to enable delegation.');
    }
    const footer = compact ? '←→ Tabs  Enter Back' : '←→ Page    Enter Back    Esc Close';
    if (height - lines.length > 2) rule();
    if (height - lines.length >= 2) dim(controls + (width < 42 || page === 4 || page === 0 || page === 2 ? '' : '   M Model   P ' + (scope === 'on' ? 'Preview' : 'Live')));
    if (lines.length >= height) lines.length = height - 1;
    dim(footer);
    return finish();
  });
  let pendingPlan;

  function delegation(text) {
    if (!text || !text.trim() || config.mode !== 'on' || config.agents === 'off' || /^\s*\//.test(text)) return null;
    return makeTeam(text, config, previous);
  }

  function attachWorker(team, job, id) {
    if (!job || !id || job.id && job.id !== id || team.workers.has(id) && team.workers.get(id) !== job) return false;
    job.id = id;
    team.workers.set(id, job);
    return true;
  }

  function findChild(team, event) {
    const job = team.workers.get(event.agentId);
    if (!job || job.turnId && event.turnId !== job.turnId) return null;
    return job;
  }

  function paint(turn, indicator, redraw) {
    if (turn !== active || turn.indicator === indicator) return;
    turn.indicator = indicator;
    if (config.report !== 'quiet') redraw();
  }

  on('prompt.submit', async ($, e, next) => {
    if (e.turnId) return next(e);
    pendingPlan = undefined;
    if (e.command || e.isMeta || !e.text?.trim()) return next(e);
    if (e.origin?.kind && !['composer', 'bridge', 'sdk'].includes(e.origin.kind)) return next(e);
    const team = delegation(e.text);
    pendingPlan = team ? {
      text: e.text,
      team,
      mode: config.agents,
      preset: config.preset
    } : undefined;
    if (!team) return next(e);
    const submitted = pendingPlan;
    const context = instructions(team.jobs, team.mode);
    let result;
    try {
      result = await next({
        ...e,
        context: [...(e.context || []), context]
      });
      return result;
    } finally {
      if (submitted === pendingPlan && (!result || result.drop !== undefined || result.text !== e.text || !result.context?.includes(context))) pendingPlan = undefined;
    }
  });

  on('classic.Stop', async ($, e, next) => {
    const t = active?.team;
    const response = await next(e);
    if (!t || t !== active?.team || e.agent_id || e.stop_hook_active || t.reminded || t.blocked || response.block || response.preventContinuation) return response;
    const left = missing(t);
    if (!left.length || t.jobs.some(j => j.state === 'running')) return response;
    t.reminded = true;
    return {
      ...response,
      block: 'Delegate remaining work using the Agent tool for ' + left.map(k => '[AE:' + k + ']').join(', ') + '. If blocked or awaiting clarification, explain what remains and stop.'
    };
  });

  on('turn.start', ($, e, next) => {
    if (e.agentId) {
      const t = active?.team;
      if (t) {
        const tag = e.text?.match(workerKey)?.[1]?.toLowerCase();
        const job = t.jobs.find(j => j.state === 'running' && j.key === tag && !j.turnId && e.text.includes(j.stamp));
        if (attachWorker(t, job, e.agentId)) job.turnId = e.turnId;
      }
      return next(e);
    }
    const pending = pendingPlan;
    pendingPlan = undefined;
    active = null;
    current = '';
    const text = e.text || '';
    if (config.mode === 'off' || /^\s*\//.test(text) || !text.trim() && !previous) return next(e);
    const manual = config.manual !== 'auto';
    const team = pending && pending.text === text && config.agents === pending.mode && config.preset === pending.preset && config.mode === 'on' ? pending.team : null;
    let choice;
    if (manual) choice = {
      level: config.manual,
      why: 'One-time override'
    };else if (team) choice = {
      level: coordinatorEffort(team.jobs),
      why: agentSummary(team.jobs, team.mode)
    };else choice = decide(text, previous, config.preset);
    active = {
      team,
      id: e.turnId,
      mode: config.mode,
      preset: config.preset,
      cost: 0,
      lower: 0,
      priced: 0,
      manual,
      errors: 0,
      steps: 0,
      changed: 0,
      escalations: 0,
      usage: emptyUsage(),
      usageSteps: 0,
      ...choice
    };
    return next(e);
  });

  on('turn.step', async function* ($, e, next) {
    const a = active;
    if (!a) return yield* next(e);
    if (e.agentId) {
      const team = a.team;
      const job = team && findChild(team, e);
      if (!job || job.state !== 'running') return yield* next(e);
      const model = profile(e.model);
      const level = model && effortNames.has(e.effort) ? targetFor(model, job.level, true, a.preset) : null;
      job.sent = level || 'native';
      team.requests++;
      paint(a, workerTitle[job.key] + ' · ' + (level ? gauge(level) : 'model default'), () => $.ui.invalidate('ui.render'));
      const result = yield* next(level && level !== e.effort ? {
        ...e,
        effort: level
      } : e);
      job.observed = true;
      const billed = result.usage?.model ? profile(result.usage.model) : model;
      const estimate = billed && quote(billed, result.usage);
      if (estimate) {
        team.priced++;
        team.cost += estimate.cost;
      }
      if (result.usage) team.output = (team.output || 0) + countOf(result.usage.output_tokens);
      return result;
    }
    if (a.id !== e.turnId || a.mode !== config.mode) return yield* next(e);
    const model = profile(e.model);
    if (!model || !effortNames.has(e.effort)) {
      lastRequest = !model ? 'Last request passed through. Its model ID is outside the supported list.' : model.name + ' · No supported effort value. Check /effort and your Claude Code configuration.';
      current = 'Using model defaults';
      paint(a, '', () => $.ui.invalidate('ui.render'));
      return yield* next(e);
    }
    if (!a.steps && a.manual && config.manual === a.level) config.manual = 'auto';
    a.steps++;
    lastModel = model;
    const target = targetFor(model, a.level, a.manual || !!a.team, a.preset);
    a.target = target;
    a.name = a.name && a.name !== model.name ? 'Mixed' : model.name;
    const changed = e.effort !== target;
    if (changed) a.changed++;
    const indicator = a.team ? 'Coordinator · ' + gauge(target) : (a.mode === 'on' ? '' : 'Preview · ') + gauge(target);
    current = model.name + ' · ' + indicator;
    lastRequest = 'Last main request · ' + current;
    paint(a, indicator, () => $.ui.invalidate('ui.render'));
    const result = yield* next(changed && a.mode === 'on' ? {
      ...e,
      effort: target
    } : e);
    if (result.usage) {
      a.usageSteps++;
      addUsage(a.usage, result.usage);
    }
    const billed = result.usage?.model ? profile(result.usage.model) : model;
    const estimate = billed && quote(billed, result.usage);
    if (estimate) {
      a.priced++;
      a.cost += estimate.cost;
      if (a.mode === 'on' && target !== model.cap && billed.key === model.key) a.lower += estimate.out;
    }
    return result;
  });

  on('agent.spawn', async ($, e, next) => {
    const t = active?.team;
    if (!t) return next(e);
    if (e.parentAgentId) return t.workers.has(e.parentAgentId) ? {
      deny: 'Workers cannot start additional agents.'
    } : next(e);
    const job = t.jobs.find(j => j.state === 'running' && j.call && j.call === e.tool_use_id);
    if (!job) return next(e);
    if (e.fork || e.background || e.resume || e.workflow || e.isTeammate || e.subagentType !== 'general-purpose' || !e.prompt?.includes(job.stamp)) return {
      deny: 'This group needs a fresh foreground general-purpose worker.'
    };
    const result = await next(e);
    if (result.deny || !attachWorker(t, job, result.agentId)) job.failed = true;
    return result;
  }).catch(($, e, next) => next.called ? next(e) : {
    deny: 'Could not validate the worker launch.'
  });

  on('tool.call', async ($, e, next) => {
    const a = active;
    const t = a?.team;
    if (t && e.agentId) {
      const job = t.workers.get(e.agentId);
      if (!job) return next(e);
      if (job.state !== 'running') return {
        deny: 'This assignment has ended.'
      };
      if (['Agent', 'Task', 'Workflow'].includes(e.tool)) return {
        deny: 'Workers cannot delegate again.'
      };
      if (job.key === 'review' && !['Read', 'Glob', 'Grep', 'ToolSearch', 'ListMcpResourcesTool'].includes(e.tool)) return {
        deny: 'Review is read-only. Use Read, Glob or Grep.'
      };
      return next(e);
    }
    if (t) {
      if (e.tool === 'ToolSearch') return next(e);
      if (e.tool === 'AskUserQuestion') {
        t.blocked = true;
        return next(e);
      }
      if (e.tool !== 'Agent') return {
        deny: 'Coordinator only. Delegate with Agent using ' + t.jobs.map(j => '[AE:' + j.key + ']').join(', ') + '.'
      };
      const key = e.prompt?.match(workerKey)?.[1]?.toLowerCase();
      const job = t.jobs.find(j => j.key === key);
      if (!job) return {
        deny: 'Start the Agent prompt with one of ' + t.jobs.map(j => '[AE:' + j.key + ']').join(', ')
      };
      if (job.state !== 'pending') return {
        deny: 'This group was already dispatched. Do not duplicate it.'
      };
      if (e.run_in_background || e.isolation || e.team_name || e.resume || e.name || e.fork || e.subagent_type && e.subagent_type !== 'general-purpose') return {
        deny: 'Use a new foreground general-purpose Agent without team, name or worktree.'
      };
      if (job.after?.some(k => !t.jobs.some(j => j.key === k && j.state === 'returned'))) return {
        deny: 'Wait for prerequisite groups to return first.'
      };
      if (t.mode !== 'parallel' && t.jobs.some(j => j.state === 'running')) return {
        deny: 'Wait for the previous worker before continuing.'
      };
      job.state = 'running';
      job.call = e.tool_use_id;
      job.stamp = '[AutoEffort ' + String(e.tool_use_id || a.id).replace(/[^a-z0-9_-]/gi, '').slice(-64) + ' ' + job.key + ']';
      const note = job.key === 'review' ? 'Inspect and report findings only. No modifications.' : 'Work only on this assignment. Verify the result.';
      try {
        const result = await next({
          ...e,
          prompt: e.prompt + '\n' + job.stamp + ' ' + note + ' Do not delegate. Report completed work, checks and blockers.'
        });
        if (result.deny || result.isError || job.failed || !job.observed || !job.answered) {
          job.state = result.deny ? 'denied' : job.failure || 'unverified';
          t.blocked = true;
        } else job.state = 'returned';
        return result;
      } finally {
        if (job.state === 'running') {
          job.state = 'interrupted';
          t.blocked = true;
        }
      }
    }
    const result = await next(e);
    if (a && a === active && a.steps && !a.manual && !e.agentId && e.tool === 'Bash' && !result.deny && a.level !== 'xhigh') {
      if (!result.isError) a.errors = 0;else if (++a.errors >= 2) {
        a.errors = 0;
        a.level = raise(a.level);
        a.why = 'Consecutive command errors';
        a.escalations++;
      }
    }
    return result;
  }).catch(($, e, next) => next.called ? next(e) : {
    deny: 'AutoEffort could not check this tool call.'
  });

  on('turn.complete', async ($, e, next) => {
    const a = active;
    const result = await next(e);
    if (e.agentId) {
      const job = a?.team && findChild(a.team, e);
      if (job) {
        job.answered = e.reason === 'answer' && !e.isAborted;
        if (e.reason === 'refusal') job.failure = 'refused';else if (e.reason === 'aborted' || e.isAborted) job.failure = 'interrupted';else if (e.reason === 'error') job.failure = 'error';
        if (!job.answered) job.failed = true;
      }
      return result;
    }
    if (!a || a.id !== e.turnId || a !== active) return result;
    active = null;
    current = '';
    const t = a.team;
    let warning = '';
    if (t) {
      agentCost += t.cost;
      agentSteps += t.requests;
      agentPriced += t.priced;
      for (const job of t.jobs) if (job.state === 'running') job.state = 'interrupted';
      teamReport = describe(t.jobs);
      const incomplete = missing(t);
      if (incomplete.length) warning = 'AutoEffort could not verify delegation for ' + incomplete.join(', ') + '. Check the work before relying on it.';
      a.why += ' · ' + (t.jobs.length - incomplete.length) + '/' + t.jobs.length + ' workers returned';
      remember(teams, {
        mode: t.mode,
        rows: t.jobs.map(j => ({
          name: workerTitle[j.key],
          effort: j.sent === 'native' ? 'Default' : modeLabel(j.sent || j.level),
          state: j.state
        })),
        steps: t.requests,
        priced: t.priced,
        cost: t.priced ? money(t.cost) : '—',
        note: warning || (t.mode !== config.agents && config.agents === 'parallel' ? 'Kept sequential to avoid conflicting edits.' : 'Returned means the agent answered. Check its work.')
      });
    }
    const append = text => ({
      ...result,
      text: (result.text && result.text !== e.answer ? result.text + '\n' : '') + text
    });
    if (!a.steps) {
      skipped++;
      previous = undefined;
      last = 'No eligible main request. Check the model and effort settings.';
      return warning ? append(warning) : result;
    }
    previous = a.team ? a.team.jobs.reduce((best, j) => levels.indexOf(j.level) > levels.indexOf(best) ? j.level : best, 'low') : a.level;
    const all = stats[a.mode];
    const group = all.byModel[a.name] ||= totals();
    const usage = e.usage || (a.usageSteps ? a.usage : null);
    for (const g of [all, group]) record(g, a, e, usage);
    const label = (a.mode === 'on' ? '' : 'Preview · ') + gauge(a.target);
    const out = usage ? number(countOf(usage.output_tokens)) : 'unknown';
    const cost = a.priced || t?.priced ? money(a.cost + (t?.cost || 0)) + ' est.' : 'unpriced';
    const outcome = e.isAborted || e.reason === 'aborted' ? ' · interrupted' : e.reason && e.reason !== 'answer' ? ' · ' + e.reason : '';
    last = a.name + ' · ' + label + ' · ' + a.why + outcome + ' · ' + a.steps + ' req · ' + out + ' out · ' + cost;
    remember(history, {
      text: last,
      name: a.name,
      level: a.target,
      mode: a.mode,
      why: a.why + outcome,
      steps: a.steps,
      changed: a.changed,
      out,
      cost,
      workers: t?.jobs.length
    });
    current = 'Last · ' + a.name + ' · ' + label;
    if (warning) return append(warning);
    return config.report === 'detail' && config.mode !== 'off' ? append('AutoEffort · ' + last) : result;
  });
}
