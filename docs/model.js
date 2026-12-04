export function simulate({arrivalsPerHour,serviceMinutes,agents,hours}){
  if(![arrivalsPerHour,serviceMinutes,agents,hours].every(Number.isFinite)||arrivalsPerHour<1||arrivalsPerHour>40||serviceMinutes<=0||serviceMinutes>45||!Number.isInteger(agents)||agents<1||agents>8||!Number.isInteger(hours)||hours<1||hours>24)throw new RangeError('Invalid scenario');
  const duration=hours*60, count=Math.floor(arrivalsPerHour*hours), available=Array(agents).fill(0), jobs=[];
  for(let i=0;i<count;i++){
    const arrival=i*60/arrivalsPerHour;
    const worker=available.indexOf(Math.min(...available));
    const start=Math.max(arrival,available[worker]),finish=start+serviceMinutes;
    available[worker]=finish;
    jobs.push({arrival,start,finish});
  }
  const completed=jobs.filter(j=>j.finish<=duration).length;
  const started=jobs.filter(j=>j.start<duration);
  const averageWait=started.length?started.reduce((sum,j)=>sum+j.start-j.arrival,0)/started.length:0;
  const timeline=Array.from({length:hours+1},(_,h)=>({hour:h,unfinished:jobs.filter(j=>j.arrival<h*60&&j.finish>h*60).length}));
  return {arrivals:count,completed,unfinished:count-completed,started:started.length,averageWait,timeline};
}
export function compare(input){
  const current=simulate(input);
  if(!Number.isFinite(input.saving)||input.saving<0||input.saving>90)throw new RangeError('Invalid savings');
  const proposed=simulate({...input,serviceMinutes:input.serviceMinutes*(1-input.saving/100),agents:input.proposedAgents});
  return {current,proposed};
}
