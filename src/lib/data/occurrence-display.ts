/** Visualiza contagens, sem estimar risco ou probabilidade de vitimização. */
export type CountForDisplay = {count:number;known_total:number;unknown_hours:number};
export function recordDisplay(row?:CountForDisplay){
 if (!row || row.known_total===0) return {label:"Horário sem dados",color:"#a6adb6"};
 const count=row.count;
 return {label:`${count} registro(s) no período`,color:count===0?"#c4d9ec":count<=2?"#77a9cf":count<=5?"#3976a8":"#174b79"};
}
