(function(){
'use strict';
const KEY='mystery-lab-creator-analysis-v1', $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stop=new Set('これ それ あれ この その あの ここ そこ ため こと もの よう です ます した して いる ある なる から まで そして しかし また でも ので という など について つまり とき ほう 自分 今回 動画 チャンネル'.split(' '));
const rx={hook:/なぜ|どうして|まさか|実は|知らない|衝撃|驚|秘密|真相|理由|結末|最後|もし|本当に|一体|たった|わずか|危険|異常|謎|突然/,question:/\?|？|なぜ|どうして|でしょうか|なのか|何が|誰が|どこで|いつ/,reveal:/実は|ところが|しかし|意外|判明|明らか|発覚|真相|正体|結論|つまり|実際/,evidence:/資料|記録|証言|報告|調査|研究|統計|データ|映像|写真|文書|出典|公式|確認/,transition:/次に|一方|ところで|その後|さらに|では|続いて|そして|ところが|しかし|最後に/,emotion:/恐ろし|怖|衝撃|悲劇|残酷|驚|不気味|異常|危険|感動|怒り|悲し/,cta:/チャンネル登録|高評価|コメント|フォロー|次の動画|ご覧ください|概要欄|通知/};
function toSec(s){const m=String(s).match(/^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})$/);return m?Number(m[1]||0)*3600+Number(m[2])*60+Number(m[3]):null}
function parse(raw){return String(raw||'').split(/\r?\n/).map((s,i)=>{s=s.trim();if(!s)return null;const m=s.match(/^\[?(\d{1,2}:\d{2}(?::\d{2})?)\]?\s*(?:[-–—|：:]\s*)?(.+)$/);return m?{time:toSec(m[1]),stamp:m[1],text:m[2].trim(),line:i+1}:{time:null,stamp:null,text:s,line:i+1}}).filter(Boolean)}
function tokens(s){if(typeof Intl!=='undefined'&&Intl.Segmenter){const seg=new Intl.Segmenter('ja',{granularity:'word'});return Array.from(seg.segment(String(s||''))).filter(x=>x.isWordLike&&x.segment.length>=2).map(x=>x.segment)}return String(s||'').match(/[一-龯ぁ-んァ-ヶー]{2,}|[a-zA-Z0-9]{3,}/g)||[]}
function parseCaptionFile(raw){const text=String(raw||'').replace(/^\uFEFF/,'').replace(/\r/g,'');const blocks=text.split(/\n\s*\n/);const out=[];for(const block of blocks){const lines=block.split('\n').map(x=>x.trim()).filter(Boolean);const ti=lines.findIndex(x=>/^(?:\d{2}:)?\d{2}:\d{2}[,.]\d{3}\s*-->/.test(x));if(ti>=0){const m=lines[ti].match(/^((?:\d{2}:)?\d{2}:\d{2})[,.]\d{3}/);if(m){let stamp=m[1];if(stamp.split(':').length===2)stamp='00:'+stamp;out.push('['+stamp+'] '+lines.slice(ti+1).filter(x=>!/^\d+$/.test(x)&&!/^WEBVTT/.test(x)).join(' '));}}}if(out.length)return out.join('\n');return text.replace(/^WEBVTT[^\n]*\n?/,'').trim();}
function hits(s){return Object.keys(rx).filter(k=>rx[k].test(s))}
function analyze(v){
 const lines=parse(v.transcript), timed=lines.filter(x=>x.time!==null).sort((a,b)=>a.time-b.time),full=lines.map(x=>x.text).join(' '),tok=tokens(full),first=lines.slice(0,Math.max(1,Math.ceil(lines.length*.12))).map(x=>x.text).join(' ');
 const dur=Number(v.duration)||(timed.length?Math.max.apply(null,timed.map(x=>x.time)):0),freq={};
 tok.forEach(w=>{w=w.toLowerCase();if(!stop.has(w))freq[w]=(freq[w]||0)+1});
 const top=Object.keys(freq).filter(k=>freq[k]>1).sort((a,b)=>freq[b]-freq[a]).slice(0,12).map(k=>({term:k,count:freq[k]}));
 const groups={};Object.keys(rx).forEach(k=>groups[k]=lines.filter(x=>rx[k].test(x.text)).slice(0,18).map(x=>({time:x.stamp,line:x.line,text:x.text})));
 const gaps=timed.slice(1).map((x,i)=>x.time-timed[i].time).filter(x=>x>=0),wpm=dur?Math.round(tok.length/(dur/60)):null;
 const score=Math.min(100,(hits(first).includes('hook')?18:0)+(hits(first).includes('question')?12:0)+(groups.question.length?12:0)+(groups.reveal.length?14:0)+(groups.evidence.length?14:0)+(groups.transition.length?10:0)+(groups.emotion.length?8:0)+(groups.cta.length?5:0)+(timed.length>=3?7:0));
 const q=timed.length>=5&&tok.length>=120?'十分':timed.length>=2&&tok.length>=40?'限定的':'不足';
 const bounds=[0,.25,.5,.75,1].map(p=>Math.round(dur*p)),chapters=[];
 for(let i=0;i<4;i++){const seg=lines.filter(x=>x.time===null?i===0:x.time>=bounds[i]&&(i===3?x.time<=bounds[i+1]:x.time<bounds[i+1]));if(seg.length)chapters.push({label:['導入・フック','前提・状況整理','展開・証拠/転換','結論・余韻'][i],from:bounds[i],to:bounds[i+1],lines:seg.length,excerpt:seg.slice(0,2).map(x=>x.text).join(' / ')})}
 const rec=[];if(!hits(first).includes('hook'))rec.push('冒頭に具体的な疑問・意外性・視聴者への約束を置く構成を検証する。');if(!groups.question.length)rec.push('中盤に未解決の問いを置き、後半で回収する設計があるか確認する。');if(!groups.reveal.length)rec.push('反証・意外な事実・新しい視点などの転換点を確認する。');if(!groups.evidence.length)rec.push('主張を支える資料・証言・記録の提示箇所を確認する。');if(timed.length<3)rec.push('タイムコード付き字幕を追加し、章境界と展開速度を比較する。');if(!v.visual.trim())rec.push('映像・字幕・BGM・効果音・ズームの観察メモがないため、視覚/音響編集は未評価。');
 return {schema_version:1,id:'AN-'+Date.now().toString(36),analyzed_at:new Date().toISOString(),title:v.title,video_url:v.url,channel:v.channel,evidence:{transcript_lines:lines.length,timestamped_lines:timed.length,word_count:tok.length,duration_seconds:dur||null,source:'ユーザー提供の字幕/文字起こし・観察メモ'},metrics:{structural_signal_score:score,confidence:q,estimated_words_per_minute:wpm,mean_timestamp_gap_seconds:gaps.length?Math.round(gaps.reduce((a,b)=>a+b,0)/gaps.length):null,top_terms:top},opening:{text:first.slice(0,700),signals:hits(first)},chapters:chapters,markers:groups,visual_audio:{visual_observations:v.visual.trim()||'未提供。映像そのものは解析していない。',audio_observations:v.audio.trim()||'未提供。音声そのものは解析していない。'},recommendations:rec,limitations:['この結果は貼り付けられた字幕・文字起こし・観察メモのみの解析。URL先の動画を再生・視聴した結果ではない。','キーワード検出は編集意図の証明ではなく、文脈を人間が確認する必要がある。','映像カット、字幕位置、BGM、効果音、ズーム等は観察データなしでは評価しない。','構造スコアは比較用ヒューリスティックであり、再生数・視聴維持率・成功確率を予測しない。']};
}
function md(r){let s='# Creator Intelligence 分析レポート\n\n- 動画：'+(r.title||'未入力')+'\n- チャンネル：'+(r.channel||'未入力')+'\n- URL：'+(r.video_url||'未入力')+'\n- 分析日時：'+r.analyzed_at+'\n\n## 分析品質\n- 構造シグナル：'+r.metrics.structural_signal_score+'/100（比較用）\n- データ充足度：'+r.metrics.confidence+'\n- 字幕行数：'+r.evidence.transcript_lines+'\n- タイムコード行数：'+r.evidence.timestamped_lines+'\n- 単語数：'+r.evidence.word_count+'\n- 推定発話速度：'+(r.metrics.estimated_words_per_minute??'算出不可')+'語/分\n\n## 冒頭\n'+r.opening.text+'\n\n## 構成区分\n';r.chapters.forEach(c=>s+='- '+c.label+'（'+c.from+'〜'+c.to+'秒、'+c.lines+'行）：'+c.excerpt+'\n');s+='\n## 検出マーカー\n';Object.keys(r.markers).forEach(k=>{s+='\n### '+k+'\n';r.markers[k].forEach(x=>s+='- '+(x.time||'時刻なし')+' '+x.text+'\n')});s+='\n## 映像・音響観察\n- 映像：'+r.visual_audio.visual_observations+'\n- 音響：'+r.visual_audio.audio_observations+'\n\n## 改善提案\n';r.recommendations.forEach(x=>s+='- '+x+'\n');s+='\n## 制約\n';r.limitations.forEach(x=>s+='- '+x+'\n');return s}
function db(){try{const x=JSON.parse(localStorage.getItem(KEY)||'{"schema_version":1,"reports":[]}');return x.schema_version===1&&Array.isArray(x.reports)?x:{schema_version:1,reports:[]}}catch(e){return {schema_version:1,reports:[]}}}
function save(d){const s=JSON.stringify(d);localStorage.setItem(KEY,s);if(localStorage.getItem(KEY)!==s)throw Error('保存の読み戻しに失敗')}
function show(r){const el=$('analysisOutput'),d=r.deep_analysis||{};el.innerHTML='<h3>'+esc(r.title||'分析レポート')+'</h3><p><b>構造シグナル：</b>'+r.metrics.structural_signal_score+'/100　<b>充足度：</b>'+esc(r.metrics.confidence)+'</p><p>字幕 '+r.evidence.transcript_lines+'行 / タイムコード '+r.evidence.timestamped_lines+'行 / '+r.evidence.word_count+'語 / 発話速度 '+(r.metrics.estimated_words_per_minute??'—')+'語/分</p><h4>冒頭フック検出</h4><p>'+esc(r.opening.text)+'</p><p>'+esc(r.opening.signals.join(' / '))+'</p><h4>問いと転換候補</h4><ul>'+(d.question_reveal_pairs||[]).map(x=>'<li>問い：'+esc(x.question)+' → 転換候補：'+esc(x.reveal)+'</li>').join('')+(d.unresolved_questions||[]).map(x=>'<li>未回収の問い候補：'+esc(x.question)+'</li>').join('')+'</ul><h4>主張と証拠マーカー</h4><ul>'+(d.claim_evidence_map||[]).slice(0,12).map(x=>'<li>'+esc(x.evidence_status)+'：'+esc(x.claim)+'</li>').join('')+'</ul><h4>区間別発話密度</h4><ul>'+(d.segment_pacing||[]).map(x=>'<li>'+esc(x.segment)+'：'+(x.words_per_minute??'—')+'語/分（字幕ベース）</li>').join('')+'</ul><h4>トピック候補</h4><p>'+(d.topic_clusters||[]).map(x=>esc(x.term)+'（'+x.count+'）').join('、')+'</p><h4>映像イベント候補（観察メモ由来）</h4><ul>'+(d.visual_events||[]).map(x=>'<li>'+(x.time||'時刻なし')+' '+esc(x.label)+'：'+esc(x.text)+'</li>').join('')+'</ul><h4>音響イベント候補（観察メモ由来）</h4><ul>'+(d.audio_events||[]).map(x=>'<li>'+(x.time||'時刻なし')+' '+esc(x.label)+'：'+esc(x.text)+'</li>').join('')+'</ul><h4>タイムコード警告</h4><ul>'+(d.timestamp_issues||[]).map(x=>'<li>行'+x.line+'：'+esc(x.issue)+'</li>').join('')+'</ul><h4>構成の仮区分</h4><ul>'+r.chapters.map(c=>'<li>'+esc(c.label)+'（'+c.from+'〜'+c.to+'秒） '+esc(c.excerpt)+'</li>').join('')+'</ul><h4>改善提案</h4><ul>'+r.recommendations.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul><p class="small muted">詳細レポートはMarkdown保存できます。字幕ベースの候補分析であり、映像・音響そのものを自動解析した結果ではありません。</p>';el.dataset.id=r.id}
function list(){const el=$('analysisHistory'),d=db();el.innerHTML=d.reports.length?d.reports.slice(0,25).map(r=>'<article class="item"><h3>'+esc(r.title||'無題')+'</h3><div class="meta">'+esc(r.channel||'チャンネル未指定')+' ・ '+new Date(r.analyzed_at).toLocaleString('ja-JP')+'</div><p>構造シグナル '+r.metrics.structural_signal_score+'/100 ・ '+esc(r.metrics.confidence)+' ・ 字幕 '+r.evidence.transcript_lines+'行</p><div class="item-actions"><button class="btn" data-open="'+esc(r.id)+'">表示</button><button class="btn" data-md="'+esc(r.id)+'">Markdown保存</button></div></article>').join(''):'<div class="empty">分析レポートはまだありません。</div>'}
function download(name,text,type){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([text],{type:type}));a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function init(){const run=$('runCreatorAnalysis');if(!run)return;list();const file=$('analysisCaptionFile');if(file)file.addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{$('analysisTranscript').value=parseCaptionFile(await f.text());alert('字幕ファイルを読み込みました。タイムコードと本文を確認してください。')}catch(err){alert('字幕ファイルを読み込めませんでした：'+err.message)}e.target.value=''});const compare=$('compareCreatorAnalyses');if(compare)compare.addEventListener('click',()=>{const reports=db().reports;if(reports.length<2){alert('横断比較には2本以上の分析レポートが必要です。');return}const out=$('analysisCompareOutput');const rows=reports.slice(0,20);const avg=k=>Math.round(rows.reduce((a,r)=>a+Number(r.metrics[k]||0),0)/rows.length);const qs=rows.reduce((a,r)=>a+(r.markers.question||[]).length,0),rv=rows.reduce((a,r)=>a+(r.markers.reveal||[]).length,0),ev=rows.reduce((a,r)=>a+(r.markers.evidence||[]).length,0),pairs=rows.reduce((a,r)=>a+((r.deep_analysis?.question_reveal_pairs||[]).length),0),unresolved=rows.reduce((a,r)=>a+((r.deep_analysis?.unresolved_questions||[]).length),0),byChannel={};rows.forEach(r=>{const k=r.channel||'チャンネル未記録';(byChannel[k]||(byChannel[k]=[])).push(r)});const channelHtml=Object.entries(byChannel).map(([name,list])=>'<article class="item"><b>'+esc(name)+'</b><p>分析 '+list.length+'本 / 平均構造シグナル '+Math.round(list.reduce((a,r)=>a+r.metrics.structural_signal_score,0)/list.length)+'/100 / 問い→転換候補 '+list.reduce((a,r)=>a+((r.deep_analysis?.question_reveal_pairs||[]).length),0)+'件 / 未回収候補 '+list.reduce((a,r)=>a+((r.deep_analysis?.unresolved_questions||[]).length),0)+'件</p></article>').join('');out.innerHTML='<h3>横断比較（直近'+rows.length+'本）</h3><p>平均構造シグナル：'+avg('structural_signal_score')+'/100</p><p>疑問マーカー：'+qs+' / 転換：'+rv+' / 証拠：'+ev+' / 問い→転換候補：'+pairs+' / 未回収候補：'+unresolved+'</p><h4>チャンネル別比較</h4><div class="stack">'+channelHtml+'</div><h4>動画別比較</h4><div class="stack">'+rows.map(r=>'<article class="item"><b>'+esc(r.title||'無題')+'</b><p>'+esc(r.channel||'')+' ・ '+r.metrics.structural_signal_score+'/100 ・ '+esc(r.metrics.confidence)+'</p></article>').join('')+'</div><p class="small muted">登録済み字幕分析レポートの比較です。チャンネルごとの件数が少ない場合は参考値です。再生数への因果効果を示すものではありません。</p>';});run.addEventListener('click',()=>{const v={url:$('analysisUrl').value.trim(),title:$('analysisTitle').value.trim(),channel:$('analysisChannel').value.trim(),duration:$('analysisDuration').value.trim(),transcript:$('analysisTranscript').value,visual:$('analysisVisual').value,audio:$('analysisAudio').value};if(!v.transcript.trim())return alert('字幕・文字起こしを貼り付けてください。');if(v.url&&!/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(v.url))return alert('YouTubeのHTTPS URLを入力してください。');const r=analyze(v),d=db();d.reports.unshift(r);try{save(d);show(r);list();alert('分析レポートを作成し、端末内に保存しました。')}catch(e){alert('保存できませんでした：'+e.message)}});$('analysisHistory').addEventListener('click',e=>{const id=e.target.closest('[data-open]')?.dataset.open,mid=e.target.closest('[data-md]')?.dataset.md,r=db().reports.find(x=>x.id===(id||mid));if(!r)return;if(id)show(r);if(mid)download('creator-analysis-'+r.id+'.md',md(r),'text/markdown;charset=utf-8')});$('exportAnalysisJson').addEventListener('click',()=>download('creator-analysis-backup.json',JSON.stringify(db(),null,2),'application/json'))}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();

function parseObservations(raw,kind){
 const rows=parse(raw);return rows.map(x=>{const t=x.text;let label='観察メモ';if(kind==='visual'){if(/カット|切替|切り替え|場面転換|画面転換/.test(t))label='カット/場面転換';else if(/ズーム|寄り|引き|パン|チルト|手ブレ/.test(t))label='カメラ動作';else if(/字幕|テロップ|文字/.test(t))label='字幕/テロップ';else if(/資料|写真|地図|グラフ|証拠|文書|画像/.test(t))label='資料/証拠映像';else if(/顔|表情|人物|インタビュー/.test(t))label='人物/表情';}else{if(/BGM|音楽|曲|メロディ/.test(t))label='BGM';else if(/効果音|SE|サウンドエフェクト|衝撃音|クリック音/.test(t))label='効果音';else if(/無音|沈黙|間を置/.test(t))label='無音/間';else if(/ナレーション|声|語り|話し声/.test(t))label='ナレーション/声';}return {time:x.stamp||null,seconds:x.time,label,text:t,line:x.line}});
}
function analyzeV11(v){
 const r=analyze(v),lines=parse(v.transcript),timed=lines.filter(x=>x.time!==null).sort((a,b)=>a.time-b.time);
 const questionRows=r.markers.question||[],revealRows=r.markers.reveal||[],evidenceRows=r.markers.evidence||[];
 const paired=[],unresolved=[];
 questionRows.forEach(q=>{const qIndex=lines.findIndex(x=>x.line===q.line);const answer=revealRows.find(a=>{const ai=lines.findIndex(x=>x.line===a.line);return ai>qIndex&&ai-qIndex<=8});if(answer)paired.push({question:q.text,question_time:q.time||null,reveal:answer.text,reveal_time:answer.time||null,line_distance:lines.findIndex(x=>x.line===answer.line)-qIndex});else unresolved.push({question:q.text,time:q.time||null,line:q.line})});
 const claims=lines.filter(x=>/(です|ます|だった|である|判明|確認|発見|記録|存在|起きた|発生|原因|結果)/.test(x.text)).slice(0,40).map(c=>{const ci=lines.findIndex(x=>x.line===c.line);const near=evidenceRows.filter(e=>Math.abs(lines.findIndex(x=>x.line===e.line)-ci)<=3);return {claim:c.text,time:c.stamp||null,nearby_evidence:near.map(e=>e.text),evidence_status:near.length?'近接する証拠マーカーあり':'字幕上で証拠マーカー未検出'}});
 const beats=lines.map((x,i)=>{const hs=hits(x.text);let label='説明';if(i<Math.max(1,Math.ceil(lines.length*.12))&&hs.includes('hook'))label='フック候補';else if(hs.includes('question'))label='問い';else if(hs.includes('evidence'))label='証拠提示候補';else if(hs.includes('reveal'))label='転換・開示候補';else if(hs.includes('cta'))label='CTA';else if(hs.includes('emotion'))label='感情表現';return {line:x.line,time:x.stamp||null,label,text:x.text}});
 const wordLines=lines.map(x=>({line:x.line,time:x.time,words:tokens(x.text).length}));const duration=Number(v.duration)||r.evidence.duration_seconds||0;
 const pace=[];if(duration>0){for(let i=0;i<4;i++){const from=duration*i/4,to=duration*(i+1)/4,part=wordLines.filter(x=>x.time===null?i===0:x.time>=from&&x.time<(i===3?to+1:to));const wc=part.reduce((a,x)=>a+x.words,0);pace.push({segment:['冒頭','前半','後半','終盤'][i],from_seconds:Math.round(from),to_seconds:Math.round(to),transcript_lines:part.length,word_count:wc,words_per_minute:to>from?Math.round(wc/((to-from)/60)):null})}}
 const clusters={};tokens(lines.map(x=>x.text).join(' ')).forEach(t=>{const k=t.toLowerCase();if(k.length>=2&&!stop.has(k))clusters[k]=(clusters[k]||0)+1});
 const topics=Object.entries(clusters).filter(x=>x[1]>=2).sort((a,b)=>b[1]-a[1]).slice(0,15).map(([term,count])=>({term,count}));
 const timestampIssues=[];let prev=-1;const seenTimes=new Set();lines.filter(x=>x.time!==null).forEach(x=>{if(x.time<prev)timestampIssues.push({line:x.line,issue:'タイムコードが逆行'});if(seenTimes.has(x.time))timestampIssues.push({line:x.line,issue:'同一タイムコードが重複'});seenTimes.add(x.time);if(duration>0&&x.time>duration)timestampIssues.push({line:x.line,issue:'動画尺を超過'});prev=x.time});
 const scoreParts={opening_hook:hits(lines.slice(0,Math.max(1,Math.ceil(lines.length*.12))).map(x=>x.text).join(' ')).includes('hook'),questions:questionRows.length,reveals:revealRows.length,evidence_markers:evidenceRows.length,question_reveal_pairs:paired.length,cta:(r.markers.cta||[]).length};
 const visualEvents=parseObservations(v.visual,'visual'),audioEvents=parseObservations(v.audio,'audio');
 r.deep_analysis={question_reveal_pairs:paired,unresolved_questions:unresolved,claim_evidence_map:claims,story_beats:beats,segment_pacing:pace,topic_clusters:topics,timestamp_issues:timestampIssues,visual_events:visualEvents,audio_events:audioEvents,signal_counts:scoreParts};
 r.recommendations=r.recommendations.concat(unresolved.length?['未回収の問い候補が'+unresolved.length+'件あります。後半で回答・結論に接続しているか人間が確認してください。']:[],claims.some(c=>!c.nearby_evidence.length)?['主張候補の一部に近接する証拠マーカーがありません。一次資料・記録・証言との対応を確認してください。']:[],timestampIssues.length?['タイムコードの逆行または動画尺超過が'+timestampIssues.length+'件あります。字幕ファイルを確認してください。']:[],pace.length?['区間別の発話密度を比較し、情報過多・停滞箇所を人間が確認してください。']:[],visualEvents.length?['映像観察メモから'+visualEvents.length+'件のイベント候補を分類しました。字幕/資料/カットのタイミングとナレーションを照合してください。']:[],audioEvents.length?['音響観察メモから'+audioEvents.length+'件のイベント候補を分類しました。BGM/効果音/無音の配置と展開の一致を確認してください。']:[]);
 r.limitations.push('問いと転換の対応は行間距離とキーワードによる候補抽出であり、意味的な回答・伏線回収を保証しない。');
 r.limitations.push('主張・証拠マップは近接キーワードの候補表示であり、証拠の真正性・主張の妥当性を認定しない。');
 r.limitations.push('区間別発話速度は字幕語数ベースの粗い指標であり、実際の音声速度・無音・画面変化を測定しない。');
 return r;
}
function reportMarkdownV11(r){
 let s=md(r)+'\n\n## 深掘り構造分析\n';
 const d=r.deep_analysis||{};
 s+='\n### 問いと転換候補\n';(d.question_reveal_pairs||[]).forEach(x=>s+='- 問い：'+x.question+' → 転換候補：'+x.reveal+'\n');(d.unresolved_questions||[]).forEach(x=>s+='- 未回収候補：'+x.question+'\n');
 s+='\n### 主張と証拠マーカーの近接\n';(d.claim_evidence_map||[]).forEach(x=>s+='- ['+x.evidence_status+'] '+x.claim+'\n');
 s+='\n### 区間別発話密度\n';(d.segment_pacing||[]).forEach(x=>s+='- '+x.segment+'：'+x.words_per_minute+'語/分（字幕ベース）\n');
 s+='\n### トピック候補\n';(d.topic_clusters||[]).forEach(x=>s+='- '+x.term+'：'+x.count+'\n');
 s+='\n### 映像イベント候補（観察メモ由来）\n';(d.visual_events||[]).forEach(x=>s+='- '+(x.time||'時刻なし')+' '+x.label+'：'+x.text+'\n');
 s+='\n### 音響イベント候補（観察メモ由来）\n';(d.audio_events||[]).forEach(x=>s+='- '+(x.time||'時刻なし')+' '+x.label+'：'+x.text+'\n');
 s+='\n### タイムコード警告\n';(d.timestamp_issues||[]).forEach(x=>s+='- 行'+x.line+'：'+x.issue+'\n');
 s+='\n### ストーリービート候補\n';(d.story_beats||[]).forEach(x=>s+='- '+(x.time||'時刻なし')+' '+x.label+'：'+x.text+'\n');
 return s;
}
function buildEvidenceLedger(r,transcript){
 const rows=parse(transcript), groups=r.markers||{}, ledger=[];
 rows.forEach(row=>{
  const kinds=Object.keys(groups).filter(k=>(groups[k]||[]).some(x=>x.line===row.line));
  if(!kinds.length)return;
  ledger.push({source_type:'user_supplied_transcript',source_line:row.line,timestamp:row.stamp,timestamp_seconds:row.time,text:row.text,marker_types:kinds,interpretation:'キーワード候補。文脈の人手確認が必要。'});
 });
 const deep=r.deep_analysis||{};
 (deep.claim_evidence_map||[]).forEach(x=>{
  const match=rows.find(row=>row.text===x.claim)||rows.find(row=>row.text.includes(String(x.claim||'').slice(0,18)));
  if(match)x.source_reference={source_type:'user_supplied_transcript',source_line:match.line,timestamp:match.stamp,timestamp_seconds:match.time};
 });
 const timed=rows.filter(x=>x.time!==null).length;
 const integrity={
  transcript_lines:rows.length,
  timestamped_lines:timed,
  marker_evidence_rows:ledger.length,
  source_scope:'ユーザーが入力した字幕/文字起こしのみ',
  confidence_notes:[
   rows.length<5?'字幕行数が少なく、構成判断は参考値。':null,
   timed===0?'タイムコードがなく、時間軸に関する判断はできない。':null,
   ledger.length===0?'検出マーカーがなく、根拠付きの構造候補は作成できない。':null,
   'マーカーは語句一致による候補であり、意味理解・事実確認・映像/音声認識ではない。'
  ].filter(Boolean)
 };
 deep.evidence_ledger=ledger;
 deep.evidence_integrity=integrity;
 r.deep_analysis=deep;
 return r;
}
function analyzeWithEvidence(v){
 const r=analyzeV11(v);
 return buildEvidenceLedger(r,v.transcript||'');
}
function reportWithEvidence(r){
 let s=reportMarkdownV11(r);
 const d=r.deep_analysis||{}, q=d.evidence_integrity||{};
 s+='\n\n## 根拠トレーサビリティ台帳\n';
 s+='- 対象：'+(q.source_scope||'ユーザー提供データ')+'\n';
 s+='- 字幕行：'+(q.transcript_lines??0)+' / タイムコード付き：'+(q.timestamped_lines??0)+' / マーカー根拠行：'+(q.marker_evidence_rows??0)+'\n';
 (d.evidence_ledger||[]).forEach(x=>{s+='- 行'+x.source_line+' '+(x.timestamp||'時刻なし')+' ['+x.marker_types.join(', ')+'] '+x.text+' — '+x.interpretation+'\n';});
 s+='\n### 判定上の注意\n';
 (q.confidence_notes||[]).forEach(x=>s+='- '+x+'\n');
 return s;
}
window.CreatorAnalysisEngine={analyze:analyzeWithEvidence,parseTranscript:parse,parseCaptionFile:parseCaptionFile,reportMarkdown:reportWithEvidence};

})();