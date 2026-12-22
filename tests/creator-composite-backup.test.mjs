import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync(new URL('../app/creator-intelligence.html', import.meta.url), 'utf8');

test('all inline application scripts parse', () => {
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
    .map(match => match[1]).filter(source => source.trim());
  assert.equal(scripts.length, 2);
  for (const source of scripts) assert.doesNotThrow(() => new Function(source));
});

test('primary JSON backup exports channels, recipes, and analysis reports in schema v3', () => {
  assert.ok(html.includes('schema_version:3,channels:data.channels,recipes:data.recipes,reports,research_handoffs'));
  assert.ok(html.includes('CreatorAnalysisHistory.exportReports()'));
  assert.ok(html.includes('完全バックアップ(JSON)'));
});

test('import accepts legacy schema v1 and validates complete schema v2/v3 reports before writes', () => {
  assert.ok(html.includes('isComposite?{schema_version:1,channels:x.channels,recipes:x.recipes}:x'));
  assert.ok(html.includes('CreatorAnalysisHistory.validate(x.reports)'));
  assert.ok(html.includes("const restoreWarning=isResearchComposite?"));
  assert.ok(html.includes('Research制作ブリーフの4種類すべてを、このschema v3バックアップの内容に置き換えます。'));
  assert.ok(html.includes('Research制作ブリーフは変更しません。'));
  assert.ok(html.includes('if(!confirm(restoreWarning))'));
  assert.ok(html.includes('previousLibraryRaw=localStorage.getItem(KEY)'));
  assert.ok(html.includes('previousReportsRaw=window.CreatorAnalysisHistory.raw()'));
});

test('composite import rolls both local stores back when either write fails', () => {
  assert.ok(html.includes('CreatorAnalysisHistory.restore(previousReportsRaw)'));
  assert.ok(html.includes('元の保存データは維持されています'));
  assert.ok(html.includes('完全な復元を確認できません'));
});

test('analysis report validation rejects malformed and duplicate IDs', () => {
  assert.ok(html.includes('validate:list=>{if(!Array.isArray(list)||list.length>100)return false'));
  assert.ok(html.includes('ids.has(r.id)'));
});


function inlineApplicationScripts() {
  return [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
    .map(match => match[1]).filter(source => source.trim());
}

function reportValidator() {
  const analysisScript = inlineApplicationScripts()[1];
  const match = analysisScript.match(/function validStoredReport\(r\)\{[\s\S]*?\n\}/);
  assert.ok(match, 'report validator must remain discoverable in the analysis script');
  return new Function(`${match[0]}; return validStoredReport;`)();
}

function validReportFixture() {
  return {
    id: 'report-fixture-1',
    analyzed_at: '2026-12-12T00:00:00.000Z',
    title: 'Fixture report',
    channel: 'Fixture channel',
    video_url: 'https://example.com/video',
    metrics: { structural_signal_score: 80, confidence: 'medium', top_terms: [] },
    evidence: { transcript_lines: 1, timestamped_lines: 1, word_count: 3, source: 'owned fixture' },
    opening: { text: 'Opening', signals: [] },
    chapters: [],
    markers: { hook: [], question: [], reveal: [], evidence: [], transition: [], emotion: [], cta: [] },
    visual_audio: { visual_observations: '', audio_observations: '' },
    recommendations: [],
    limitations: [],
    deep_analysis: {
      question_reveal_pairs: [], unresolved_questions: [], claim_evidence_map: [],
      story_beats: [], segment_pacing: [], topic_clusters: [], timestamp_issues: [],
      visual_events: [], audio_events: [], signal_counts: {},
      evidence_ledger: [],
      evidence_integrity: { transcript_lines: 1, timestamped_lines: 1, marker_evidence_rows: 0, source_scope: 'owned fixture', confidence_notes: [] }
    }
  };
}

test('actual report validator accepts a complete valid report fixture', () => {
  assert.equal(reportValidator()(validReportFixture()), true);
});

test('actual report validator rejects malformed dates, scores and missing nested evidence', () => {
  const validate = reportValidator();
  const badDate = validReportFixture();
  badDate.analyzed_at = 'not-a-date';
  assert.equal(validate(badDate), false);

  const badScore = validReportFixture();
  badScore.metrics.structural_signal_score = 101;
  assert.equal(validate(badScore), false);

  const missingEvidence = validReportFixture();
  delete missingEvidence.deep_analysis.evidence_integrity;
  assert.equal(validate(missingEvidence), false);
});

test('oversized JSON is rejected before any storage snapshot or write', () => {
  const size = html.indexOf("if(f.size>5*1024*1024)");
  const snapshot = html.indexOf("previousLibraryRaw=localStorage.getItem(KEY)", size);
  const parse = html.indexOf("JSON.parse(await f.text())", size);
  assert.ok(size >= 0 && snapshot > size && parse > size);
  assert.ok(size < snapshot && size < parse);
});

test('malformed JSON is parsed before either persistent store is modified', () => {
  const handler = html.slice(html.indexOf("$('fileInput').addEventListener('change'"));
  const parse = handler.indexOf('JSON.parse(await f.text())');
  const libraryWrite = handler.indexOf('localStorage.setItem(KEY,libraryRaw)');
  const reportWrite = handler.indexOf('window.CreatorAnalysisHistory.replace(importedReports)');
  assert.ok(parse >= 0 && libraryWrite > parse && reportWrite > parse);
});

test('declining replacement confirmation exits before writes', () => {
  const handler = html.slice(html.indexOf("$('fileInput').addEventListener('change'"));
  const cancel = handler.indexOf("if(!confirm(");
  const libraryWrite = handler.indexOf('localStorage.setItem(KEY,libraryRaw)');
  assert.ok(cancel >= 0 && libraryWrite > cancel);
  assert.ok(handler.slice(cancel, libraryWrite).includes("return"));
});

test('legacy v1 path leaves the analysis report store untouched', () => {
  const handler = html.slice(html.indexOf("$('fileInput').addEventListener('change'"));
  assert.ok(handler.includes("isComposite=x&&(x.schema_version===2||x.schema_version===3)"));
  assert.ok(handler.includes("if(isComposite){window.CreatorAnalysisHistory.replace(importedReports);reportsWrite=true}"));
  assert.ok(handler.includes("旧形式のバックアップを復元しました"));
});

test('both stores are read back or restored after composite import failures', () => {
  const handler = html.slice(html.indexOf("$('fileInput').addEventListener('change'"));
  assert.ok(handler.includes("if(localStorage.getItem(KEY)!==libraryRaw)throw Error"));
  assert.ok(handler.includes("CreatorAnalysisHistory.restore(previousReportsRaw)"));
  assert.ok(handler.includes("if(!rollbackOK){storageBlocked=true"));
});


function actualLibraryValidators() {
  const start = html.indexOf('function validText(');
  const end = html.indexOf('\nfunction load(){', start);
  assert.ok(start >= 0 && end > start, 'application library validators must be contiguous');
  const source = html.slice(start, end);
  return new Function('URL', source + '; return {validChannel, validRecipe, validateLibrary};')(URL);
}

function validChannelFixture() {
  return {
    id: 'channel-fixture-1', name: 'Fixture channel', url: 'https://example.com/@fixture',
    niche: 'education', language: 'Japanese', monthlyViews: 30000000,
    metricPeriod: '2026-11', metricSource: 'owned test fixture', metricUrl: '',
    metricKind: 'estimated', metricKindLabel: '第三者推定値', metricDate: '2026-12-12',
    format: 'Shorts', notes: ''
  };
}

function validRecipeFixture(channelId = 'channel-fixture-1') {
  return {
    id: 'recipe-fixture-1', channelId, videoUrl: 'https://example.com/video',
    title: 'Fixture recipe', views: '1000', date: '2026-12-12', length: '30 sec',
    hook: 'Question', storyStructure: 'Setup / reveal', editingPace: 'Fast',
    visuals: 'Original', captions: 'Japanese', audio: 'Original', transitions: 'Cut',
    retention: 'Open loop', ending: 'CTA', whatToLearn: 'Principle', originality: 'Do not copy'
  };
}

test('actual channel and recipe validators accept valid fixtures', () => {
  const v = actualLibraryValidators();
  assert.equal(v.validChannel(validChannelFixture()), true);
  assert.equal(v.validRecipe(validRecipeFixture(), new Set(['channel-fixture-1'])), true);
});

test('actual library validator accepts linked channel and recipe fixtures', () => {
  const v = actualLibraryValidators();
  const result = v.validateLibrary({schema_version:1,channels:[validChannelFixture()],recipes:[validRecipeFixture()]});
  assert.ok(result);
  assert.equal(result.channels.length, 1);
  assert.equal(result.recipes.length, 1);
});

test('actual library validator rejects duplicate IDs and unresolved recipe channel references', () => {
  const v = actualLibraryValidators();
  const channel = validChannelFixture();
  const duplicateChannel = {...channel};
  assert.equal(v.validateLibrary({schema_version:1,channels:[channel,duplicateChannel],recipes:[]}), null);
  assert.equal(v.validateLibrary({schema_version:1,channels:[channel],recipes:[validRecipeFixture('missing-channel')]}), null);
});

test('actual library validator rejects insecure URLs and invalid calendar dates', () => {
  const v = actualLibraryValidators();
  const insecure = validChannelFixture();
  insecure.url = 'http://example.com/@fixture';
  assert.equal(v.validChannel(insecure), false);
  const invalidDate = validChannelFixture();
  invalidDate.metricDate = '2026-02-30';
  assert.equal(v.validChannel(invalidDate), false);
});


test('caption file picker remains unfiltered for iOS Files and validates extensions after selection',()=>{
 const input=html.match(/<input id="analysisCaptionFile"[^>]*>/);
 assert.ok(input);
 assert.doesNotMatch(input[0],/\baccept\s*=/i);
 const handler=html.slice(html.indexOf("$('analysisCaptionFile').addEventListener('change'"));
 assert.ok(handler.includes("!['vtt','srt','txt'].includes(ext)"));
});

test('caption files above 2 MiB are rejected before reading and the picker is reset',()=>{
 const handler=html.slice(html.indexOf("$('analysisCaptionFile').addEventListener('change'"));
 const size=handler.indexOf('if(f.size>2*1024*1024)');
 const read=handler.indexOf('await f.text()');
 const reset=handler.indexOf("e.target.value=''",size);
 assert.ok(size>=0 && read>size && reset>size);
 assert.ok(handler.slice(size,read).includes("e.target.value=''"));
});

test('caption file import fills the transcript field only after parsing and reports failures',()=>{
 const handler=html.slice(html.indexOf("$('analysisCaptionFile').addEventListener('change'"));
 assert.ok(handler.includes('window.CreatorAnalysisEngine.parseCaptionFile(raw)'));
 assert.ok(handler.includes("$('analysisTranscript').value="));
 assert.ok(handler.includes("字幕ファイルを読み込みました"));
 assert.ok(handler.includes("字幕ファイルを読み込めませんでした"));
});


test('caption picker rejects unsupported extensions and resets before reading',()=>{
 const handler=html.slice(html.indexOf("$('analysisCaptionFile').addEventListener('change'"));
 const type=handler.indexOf("!['vtt','srt','txt'].includes(ext)");
 const read=handler.indexOf('await f.text()');
 const reset=handler.indexOf("e.target.value=''");
 assert.ok(type>=0 && reset>type && read>type);
 assert.ok(handler.slice(type,read).includes('return'));
});

test('empty caption files are rejected before reading and never replace the transcript',()=>{
 const handler=html.slice(html.indexOf("$('analysisCaptionFile').addEventListener('change'"));
 const empty=handler.indexOf('if(!f.size)');
 const read=handler.indexOf('await f.text()');
 const transcript=handler.indexOf("$('analysisTranscript').value=");
 assert.ok(empty>=0 && read>empty && transcript>read);
 assert.ok(handler.slice(empty,read).includes('return'));
});


test('caption picker stays unfiltered for iOS Files and exposes a paste fallback',()=>{
 const input=html.match(/<input id="analysisCaptionFile"[^>]*>/);
 assert.ok(input,'caption file input must exist');
 assert.doesNotMatch(input[0],/\baccept\s*=/i,'do not MIME-filter SRT in iOS Files');
 const field=html.slice(html.indexOf('id="analysisCaptionFile"')-160,html.indexOf('id="analysisCaptionFile"')+600);
 assert.match(field,/字幕本文を直接貼り付け/);
});



test('unknown monthly views accept null and legacy numeric values while measured metrics require numbers', () => {
  const script = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(x => x[1]).filter(x => x.trim())[0];
  const match = script.match(/function validChannel\(c\)\{[\s\S]*?\n\}/);
  assert.ok(match, 'actual channel validator must be present');
  const validText = (v, max = 5000, required = false) => typeof v === 'string' && v.length <= max && (!required || v.trim().length > 0);
  const validHttpsUrl = (v, optional = false) => optional && v === '' || typeof v === 'string' && /^https:\/\//.test(v);
  const validDateOnly = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
  const validate = new Function('validText','validHttpsUrl','validDateOnly', match[0] + '; return validChannel;')(validText,validHttpsUrl,validDateOnly);
  const fixture = {id:'CH-fixture',name:'Fixture',url:'https://example.com/channel',niche:'Research',language:'Japanese',monthlyViews:null,metricPeriod:'2026-11',metricSource:'Fixture',metricUrl:'',metricKind:'unknown',metricKindLabel:'不明・未確認',metricDate:'2026-12-20',format:'Shorts',notes:''};
  assert.equal(validate({...fixture,monthlyViews:null}), true);
  assert.equal(validate({...fixture,monthlyViews:0}), true);
  assert.equal(validate({...fixture,monthlyViews:12}), true);
  assert.equal(validate({...fixture,metricKind:'estimated',monthlyViews:null}), false);
  assert.equal(validate({...fixture,metricKind:'unknown',monthlyViews:-1}), false);
  const recipeMatch = script.match(/function validRecipe\(r,channelIds\)\{[\s\S]*?\n\}/);
  const libraryMatch = script.match(/function validateLibrary\(x\)\{[\s\S]*?\n\}/);
  assert.ok(recipeMatch && libraryMatch, 'actual library and recipe validators must be present');
  const validateRecipe = new Function('validText','validHttpsUrl','validDateOnly',recipeMatch[0]+'; return validRecipe;')(validText,validHttpsUrl,validDateOnly);
  const validateLibrary = new Function('validChannel','validRecipe',libraryMatch[0]+'; return validateLibrary;')(validate,validateRecipe);
  assert.ok(validateLibrary({schema_version:1,channels:[{...fixture,monthlyViews:null}],recipes:[]}));
  assert.ok(validateLibrary({schema_version:1,channels:[{...fixture,monthlyViews:0}],recipes:[]}));
  assert.equal(validateLibrary({schema_version:1,channels:[{...fixture,metricKind:'estimated',monthlyViews:null}],recipes:[]}),null);
});

test('monthly views form predicate accepts blank unknown and rejects blank measured metrics', () => {
  const handler = html.slice(html.indexOf("$('channelForm').addEventListener('submit'"));
  const ifStart = handler.indexOf('if(');
  assert.ok(ifStart >= 0);
  let depth = 0, end = -1;
  for (let i = ifStart + 2; i < handler.length; i++) {
    if (handler[i] === '(') depth++;
    else if (handler[i] === ')') {
      depth--;
      if (depth === 0) { end = i; break; }
    }
  }
  assert.ok(end > ifStart, 'submit validation condition must be extractable');
  const invalidCondition = handler.slice(ifStart + 3, end);
  const isValid = new Function('f','validText','validHttpsUrl','validDateOnly','return !(' + invalidCondition + ');');
  const text = (v,max=5000,required=false) => typeof v === 'string' && v.length <= max && (!required || v.trim().length > 0);
  const https = (v,optional=false) => optional && v === '' || typeof v === 'string' && /^https:\/\//.test(v);
  const date = v => /^\d{4}-\d{2}-\d{2}$/.test(v);
  const base = {channelName:'Fixture',channelNiche:'Research',channelLanguage:'Japanese',metricPeriod:'2026-11',metricSource:'Fixture',metricUrl:'',metricDate:'2026-12-20',metricKind:'unknown',channelFormat:'Shorts',channelNotes:'',channelUrl:'https://example.com/channel',monthlyViews:''};
  const check = f => isValid(f,text,https,date);
  assert.equal(check({...base,metricKind:'unknown',monthlyViews:''}), true);
  assert.equal(check({...base,metricKind:'unknown',monthlyViews:'0'}), true);
  assert.equal(check({...base,metricKind:'estimated',monthlyViews:''}), false);
  assert.equal(check({...base,metricKind:'estimated',monthlyViews:'12'}), true);
  assert.equal(check({...base,metricKind:'public_reported',monthlyViews:''}), false);
  assert.equal(check({...base,metricKind:'unknown',monthlyViews:'12a'}), false);
  assert.equal(check({...base,metricKind:'unknown',monthlyViews:'1.5'}), false);
  assert.equal(check({...base,metricKind:'unknown',monthlyViews:'-1'}), false);
});

test('monthly views persistence distinguishes blank unknown from numeric zero', () => {
  const handler = html.slice(html.indexOf("$('channelForm').addEventListener('submit'"));
  const match = handler.match(/monthlyViews:(f\.monthlyViews===''\?null:Number\(f\.monthlyViews\))/);
  assert.ok(match, 'channel record must preserve null versus numeric zero');
  const value = new Function('f','return (' + match[1] + ');');
  assert.equal(value({monthlyViews:''}), null);
  assert.equal(value({monthlyViews:'0'}), 0);
  assert.equal(value({monthlyViews:'12'}), 12);
});

test('unknown monthly views render unknown labels and never a false below-30M status', () => {
  const valueExpr = html.match(/c\.metricKind==='unknown'\?'月間再生数未確認':Number\(c\.monthlyViews\)\.toLocaleString\(\)\+' 再生'/);
  const statusExpr = html.match(/c\.metricKind==='unknown'\?'月間再生数未確認':\(Number\(c\.monthlyViews\)>=30000000\?'月間3,000万以上':'月間3,000万未満'\)/);
  assert.ok(valueExpr, 'channel value display expression must remain discoverable');
  assert.ok(statusExpr, 'channel threshold display expression must remain discoverable');
  const displayValue = new Function('c','return (' + valueExpr[0] + ');');
  const displayStatus = new Function('c','return (' + statusExpr[0] + ');');
  const unknown = {metricKind:'unknown',monthlyViews:null};
  assert.equal(displayValue(unknown),'月間再生数未確認');
  assert.equal(displayStatus(unknown),'月間再生数未確認');
  assert.equal(displayValue({metricKind:'estimated',monthlyViews:0}),'0 再生');
  assert.equal(displayStatus({metricKind:'estimated',monthlyViews:0}),'月間3,000万未満');
});
