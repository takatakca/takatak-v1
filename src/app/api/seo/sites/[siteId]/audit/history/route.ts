import { NextResponse } from "next/server";
import { getSeoAuditHistorySnapshots } from "@/lib/seo/seotakatak-bridge";

export const dynamic="force-dynamic";
export const runtime="nodejs";

export async function GET(request:Request,{params}:{params:Promise<{siteId:string}>}){
 const {siteId}=await params;
 const offsetText=new URL(request.url).searchParams.get("offset")??"0";
 if(!/^(0|[1-9][0-9]{0,2})$/.test(offsetText)||Number(offsetText)>100)
  return NextResponse.json({ok:false,error:"invalid_audit_history_page"},{status:400,headers:{"Cache-Control":"no-store"}});
 const result=await getSeoAuditHistorySnapshots(siteId,Number(offsetText));
 if(result.kind!=="ready"){
  const status=result.kind==="unauthorized"?403:503;
  return NextResponse.json({ok:false,error:result.kind},{status,headers:{"Cache-Control":"no-store"}});
 }
 return NextResponse.json({ok:true,siteId,history:result.page},{
  status:200,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}
 });
}
