import {describe,expect,it} from "vitest";
import {recordDisplay} from "@/lib/data/occurrence-display";
import {isAccredited,validateOrder,type MPOrder} from "@/lib/mercado-pago.server";
const base:MPOrder={id:"ORDTST123",external_reference:"ref",currency:"BRL",total_amount:"1.00",total_paid_amount:"1.00",status:"processed",status_detail:"accredited"};
describe("registros policiais",()=>{
 it("separa zero registrado de horário ausente",()=>{
   expect(recordDisplay({count:0,known_total:0,unknown_hours:12}).label).toBe("Horário sem dados");
   expect(recordDisplay({count:0,known_total:1,unknown_hours:0}).label).toBe("0 registro(s) no período");
 });
});
describe("pagamento",()=>{
 it("isola teste e produção",()=>{expect(()=>validateOrder(base,"ref","test")).not.toThrow();expect(()=>validateOrder(base,"ref","live")).toThrow();expect(()=>validateOrder({...base,id:"ORD123"},"ref","live")).not.toThrow();});
 it("exige referência, valor e moeda corretos",()=>{expect(()=>validateOrder(base,"other","test")).toThrow();expect(()=>validateOrder({...base,total_amount:"2.00"},"ref","test")).toThrow();expect(()=>validateOrder({...base,currency:"USD"},"ref","test")).toThrow();});
 it("só confirma pagamento integral creditado",()=>{expect(isAccredited(base)).toBe(true);expect(isAccredited({...base,status:"created"})).toBe(false);expect(isAccredited({...base,total_paid_amount:"0.50"})).toBe(false);});
});
