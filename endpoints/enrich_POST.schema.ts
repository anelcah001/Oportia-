import { z } from "zod";
import superjson from "superjson";
export const schema = z.object({ opportunityId: z.string().uuid() });
export type InputType = z.infer<typeof schema>;
export type EnrichmentResult = { sourceUrl:string; pageTitle:string|null; description:string|null; organization:string|null; deadline:string|null; eligibility:string|null; benefits:string|null; requirements:string|null; notes:string[] };
export const postEnrich = async (body:InputType, init?:RequestInit):Promise<EnrichmentResult> => {
  const input=schema.parse(body);
  const response=await fetch("/_api/enrich",{method:"POST",body:superjson.stringify(input),...init,headers:{"Content-Type":"application/json",...(init?.headers??{})}});
  const result=superjson.parse<EnrichmentResult|{error:string}>(await response.text());
  if(!response.ok) throw new Error((result as {error:string}).error||"Official page analysis failed.");
  return result as EnrichmentResult;
};
