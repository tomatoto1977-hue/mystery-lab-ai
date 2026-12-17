import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../app/creator-analysis-engine.js',import.meta.url),'utf8');
const context={document:{readyState:'loading',addEventListener(){}},window:{},URL,Blob,Date,Math,Set,Map,Number,String,Object,Array,RegExp};
vm.runInNewContext(source,context);
const engine=context.window.CreatorAnalysisEngine;
test('timestamp parser supports mm:ss and hh:mm:ss',()=>{
 const rows=engine.parseTranscript('[00:00] なぜ起きたのか\n[01:23] 証拠が見つかった\n[00:02:10] 実は別の理由があった');
 assert.equal(rows.length,3);assert.equal(rows[1].time,83);assert.equal(rows[2].time,130);
});
test('analysis detects hook, questions, reveal and evidence markers',()=>{
 const r=engine.analyze({title:'検証動画',url:'https://www.youtube.com/watch?v=abc',channel:'sample',duration:'180',transcript:'[00:00] なぜこの事件は起きたのでしょうか\n[00:20] 記録と証言を確認します\n[00:55] しかし実は別の真相が判明しました\n[01:30] 最後に結論を説明します',visual:'',audio:''});
 assert.ok(r.metrics.structural_signal_score>0);assert.ok(r.markers.question.length>0);assert.ok(r.markers.reveal.length>0);assert.ok(r.markers.evidence.length>0);
});
test('analysis labels missing transcript timestamps as limited evidence',()=>{
 const r=engine.analyze({title:'no timestamps',url:'',channel:'',duration:'',transcript:'冒頭の説明です\nその後、意外な事実が判明しました',visual:'',audio:''});
 assert.equal(r.evidence.timestamped_lines,0);assert.equal(r.metrics.confidence,'不足');assert.ok(r.limitations.length>=3);
});
test('report markdown keeps provenance and limitations',()=>{
 const r=engine.analyze({title:'test',url:'',channel:'',duration:'60',transcript:'[00:00] なぜでしょうか\n[00:10] 記録を確認します',visual:'',audio:''});
 const md=engine.reportMarkdown(r);assert.match(md,/制約/);assert.match(md,/URL先の動画を再生/);
});

test('SRT and WebVTT cue files convert to timestamped transcript lines',()=>{
 const srt='1\n00:00:00,000 --> 00:00:02,000\nなぜこの事件が起きたのか\n\n2\n00:00:02,000 --> 00:00:05,000\n実は記録が残っていた';
 const vtt='WEBVTT\n\n00:00:00.000 --> 00:00:02.000\n冒頭の疑問';
 assert.match(engine.parseCaptionFile(srt),/\[00:00:00\]/);
 assert.match(engine.parseCaptionFile(vtt),/\[00:00:00\]/);
 assert.equal(engine.parseTranscript(engine.parseCaptionFile(srt)).length,2);
});


test('deep analysis pairs questions and reveals and flags unresolved questions',()=>{
 const r=engine.analyze({title:'deep',url:'',channel:'',duration:'120',transcript:'[00:00] なぜこの事件は起きたのか？\n[00:15] 記録を調べました\n[00:30] しかし実は別の理由が判明しました\n[00:50] その後、証言を確認します\n[01:20] 何が本当だったのでしょうか',visual:'',audio:''});
 assert.equal(r.deep_analysis.question_reveal_pairs.length,1);
 assert.equal(r.deep_analysis.unresolved_questions.length,1);
});
test('deep analysis emits claim-evidence map, pacing and topic clusters',()=>{
 const r=engine.analyze({title:'metrics',url:'',channel:'',duration:'120',transcript:'[00:00] なぜでしょうか\n[00:10] 公式記録を確認しました\n[00:30] 調査結果が判明しました\n[01:00] 公式資料と証言が残っています',visual:'',audio:''});
 assert.ok(r.deep_analysis.claim_evidence_map.length>0);
 assert.equal(r.deep_analysis.segment_pacing.length,4);
 assert.ok(r.deep_analysis.topic_clusters.length>0);
});
test('deep analysis flags out-of-range timestamps and markdown includes analysis',()=>{
 const r=engine.analyze({title:'time',url:'',channel:'',duration:'60',transcript:'[00:00] なぜ？\n[02:00] 実は記録が判明しました',visual:'',audio:''});
 assert.equal(r.deep_analysis.timestamp_issues.length,1);
 assert.match(engine.reportMarkdown(r),/深掘り構造分析/);
});

test('timestamped visual observations classify cuts, captions and evidence shots',()=>{
 const r=engine.analyze({title:'visual',url:'',channel:'',duration:'60',transcript:'[00:00] なぜ？\n[00:20] 記録を確認します',visual:'[00:00] 顔アップ\n[00:05] 地図資料へカット\n[00:10] 画面に字幕テロップ',audio:''});
 assert.equal(r.deep_analysis.visual_events.length,3);
 assert.equal(r.deep_analysis.visual_events[1].label,'カット/場面転換');
 assert.equal(r.deep_analysis.visual_events[2].label,'字幕/テロップ');
});
test('timestamped audio observations classify music, effects and silence',()=>{
 const r=engine.analyze({title:'audio',url:'',channel:'',duration:'60',transcript:'[00:00] なぜ？\n[00:20] 記録を確認します',visual:'',audio:'[00:00] 低いBGM\n[00:10] 効果音SE\n[00:20] 一瞬の無音'});
 assert.equal(r.deep_analysis.audio_events.length,3);
 assert.equal(r.deep_analysis.audio_events[0].label,'BGM');
 assert.equal(r.deep_analysis.audio_events[1].label,'効果音');
 assert.equal(r.deep_analysis.audio_events[2].label,'無音/間');
 assert.match(engine.reportMarkdown(r),/映像イベント候補/);
});

test('deep analysis flags duplicate timestamps for subtitle quality control',()=>{
 const r=engine.analyze({title:'duplicate',url:'',channel:'',duration:'60',transcript:'[00:00] 冒頭です\n[00:10] 記録を確認します\n[00:10] 別の字幕行です',visual:'',audio:''});
 assert.equal(r.deep_analysis.timestamp_issues.filter(x=>x.issue==='同一タイムコードが重複').length,1);
});

test('evidence ledger traces detected markers to original transcript lines and timestamps',()=>{
 const r=engine.analyze({title:'trace',url:'',channel:'',duration:'60',transcript:'[00:00] なぜこの事件が起きたのでしょうか\n[00:12] 公式記録を確認しました\n[00:30] しかし実は別の真相が判明しました',visual:'',audio:''});
 assert.ok(r.deep_analysis.evidence_ledger.length>0);
 const q=r.deep_analysis.evidence_ledger.find(x=>x.marker_types.includes('question'));
 assert.equal(q.source_line,1);assert.equal(q.timestamp,'00:00');assert.equal(q.source_type,'user_supplied_transcript');
 assert.ok(r.deep_analysis.evidence_integrity.transcript_lines===3);
});
test('markdown report exports evidence provenance and confidence caveats',()=>{
 const r=engine.analyze({title:'trace report',url:'',channel:'',duration:'60',transcript:'なぜでしょうか',visual:'',audio:''});
 const md=engine.reportMarkdown(r);
 assert.match(md,/根拠トレーサビリティ台帳/);assert.match(md,/行1/);assert.match(md,/タイムコードがなく/);
});


test('untimed transcript and observation timestamps remain valid nullable values for backup restore',()=>{
 const r=engine.analyze({title:'untimed',url:'',channel:'',duration:'60',transcript:'なぜこの件が起きたのか？\\n公式記録が判明しました',visual:'顔アップ\\n資料画像へ切替',audio:'低いBGM\\n一瞬の無音'});
 const d=r.deep_analysis;
 assert.ok(d.claim_evidence_map.length>0);
 assert.ok(d.claim_evidence_map.every(x=>x.source_reference && x.source_reference.timestamp_seconds===null));
 assert.ok(d.visual_events.length>0 && d.visual_events.every(x=>x.seconds===null));
 assert.ok(d.audio_events.length>0 && d.audio_events.every(x=>x.seconds===null));
 assert.ok(d.evidence_ledger.length>0 && d.evidence_ledger.every(x=>x.timestamp_seconds===null));
});


test('engine module is UI-independent and does not register duplicate DOM handlers',()=>{
 assert.doesNotMatch(source,/document[.]/);
 assert.doesNotMatch(source,/localStorage/);
 assert.doesNotMatch(source,/addEventListener/);
});


test('plain TXT captions preserve line boundaries and strip a UTF-8 BOM',()=>{
 const txt='\ufeff冒頭の字幕です\r\n次の字幕行です\r\n最後の字幕です';
 assert.equal(engine.parseCaptionFile(txt),'冒頭の字幕です\n次の字幕行です\n最後の字幕です');
});

test('empty and untimed TXT caption files remain safe to analyze',()=>{
 assert.equal(engine.parseCaptionFile('  \r\n  '),'');
 const txt='最初の説明\nその後、証拠が見つかった';
 assert.equal(engine.parseTranscript(engine.parseCaptionFile(txt)).length,2);
});


test('timestamp parser rejects invalid minute and second ranges',()=>{
 const rows=engine.parseTranscript('[00:59] valid final minute\n[00:00:60] invalid seconds\n[00:60:00] invalid minutes\n[1:60] invalid two-part seconds');
 assert.equal(rows.length,1);
 assert.equal(rows[0].time,59);
 assert.match(rows[0].text,/00:00:60/);
 assert.match(rows[0].text,/00:60:00/);
 assert.match(rows[0].text,/1:60/);
 for(const invalid of ['[00:00:60] invalid seconds','[00:60:00] invalid minutes','[1:60] invalid two-part seconds']){
  const parsed=engine.parseTranscript(invalid);
  assert.equal(parsed[0].time,null);
  assert.equal(parsed[0].stamp,null);
 }
});

test('timestamp parser accepts valid hour-minute-second boundaries',()=>{
 const rows=engine.parseTranscript('[00:00:00] start\n[01:59:59] end of hour');
 assert.equal(rows[0].time,0);
 assert.equal(rows[1].time,7199);
});
