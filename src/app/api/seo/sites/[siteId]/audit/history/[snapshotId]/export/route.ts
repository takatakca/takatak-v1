import { NextResponse } from "next/server";
import { downloadSeoAuditHistoryCsv } from "@/lib/seo/seotakatak-bridge";

export const dynamic="force-dynamic";
export const runtime="nodejs";

export async function GET(_request:Request,{params}:{params:Promise<{siteId:string;snapshotId:string}>}){
 const {siteId,snapshotId}=await params;
 const result=await downloadSeoAuditHistoryCsv(siteId,snapshotId);
 if(result.kind!=="ready"){
  const status=result.kind==="unauthorized"?403:503;
  return NextResponse.json({ok:false,error:result.kind},{status,headers:{"Cache-Control":"no-store"}});
 }
 return new Response(result.csv,{status:200,headers:{
  "Content-Type":"text/csv; charset=utf-8",
  "Content-Disposition":'attachment; filename="seotakatak-audit-'+siteId+'-'+snapshotId+'.csv"',
  "Content-Length":String(Buffer.byteLength(result.csv,"utf8")),
  "Cache-Control":"private, no-store",
  "X-Content-Type-Options":"nosniff"
 }});
}
