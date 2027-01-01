// Display-referred 8-bit luma. These are conservative warning bands for
// Sunless daylight templates, not a perceptual or artistic quality score.
export function measure(bytes,stride=4){
 let sum=0,squares=0,black=0,white=0
 const n=bytes.length/stride
 for(let i=0;i<bytes.length;i+=stride){
  const y=stride===1?bytes[i]:.2126*bytes[i]+.7152*bytes[i+1]+.0722*bytes[i+2]
  sum+=y;squares+=y*y
  if(y<4)black++
  if(y>251)white++
 }
 const mean=sum/n
 return {mean,contrast:Math.sqrt(Math.max(0,squares/n-mean*mean)),black:black/n,white:white/n}
}

function defects(m){
 return {
  dark:Math.max(0,78-m.mean),
  bright:Math.max(0,m.mean-177),
  flat:Math.max(0,32-m.contrast),
  shadows:Math.max(0,m.black-.025)*255,
  highlights:Math.max(0,m.white-.015)*255
 }
}
export function assess(samples){
 const worst={}
 for(const sample of samples){
  for(const [name,value] of Object.entries(defects(sample))){
   worst[name]=Math.max(worst[name]||0,value)
  }
 }
 return {issues:Object.keys(worst).filter(k=>worst[k]>0),worst,
  penalty:Object.values(worst).reduce((a,b)=>a+b,0),samples}
}

export function improves(a,b){
 return b.penalty+.1<a.penalty && a.samples.every((sample,i)=>{
  const before=defects(sample),after=defects(b.samples[i])
  return Object.keys(before).every(k=>after[k]<=before[k]+.05)
 })
}

export function tune(initial,evaluate){
 let tone={brightness:initial.brightness??1,contrast:initial.contrast??1}
 const before=evaluate(tone),attempts=[]
 let best=before
 for(let pass=0;pass<3 && best.issues.length;pass++){
  const {dark,bright,flat,shadows,highlights}=best.worst
  const steps=[]
  if(dark||bright)steps.push({brightness:tone.brightness*(dark?1.18:.85)})
  if(shadows||highlights)steps.push({contrast:tone.contrast*.92})
  if(flat)steps.push({contrast:tone.contrast*1.12})
  let next=tone
  for(const step of steps){
   const candidate={...tone,...step}
   for(const k in candidate)candidate[k]=Math.min(1.5,Math.max(.5,+candidate[k].toFixed(3)))
   const result=evaluate(candidate)
   const accepted=improves(best,result)
   attempts.push({pass:pass+1,candidate,penalty:result.penalty,accepted})
   if(accepted){next=candidate;best=result}
  }
  if(next===tone)break
  tone=next
 }
 return {before,after:best,tone,attempts}
}

export function inspectVideo(bytes,frames){
 const size=160*90
 if(bytes.length!==frames*size)throw Error('Decoded frame count mismatch')
 const blank=[],flashes=[],warnings=new Set()
 let previous
 for(let i=0;i<frames;i++){
  const m=measure(bytes.subarray(i*size,(i+1)*size),1)
  if(m.contrast<1)blank.push(i)
  if(previous!==undefined&&Math.abs(previous-m.mean)>24)flashes.push(i)
  previous=m.mean
  for(const issue of assess([m]).issues)warnings.add(issue)
 }
 if(blank.length)throw Error('Blank or nearly uniform frame at '+blank[0])
 return {frames,brightnessJumps:flashes,warnings:[...warnings]}
}
