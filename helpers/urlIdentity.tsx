/** Stable comparison key for duplicate detection; never used as the displayed link. */
export function canonicalUrlKey(value:string):string|null{
  try{
    const url=new URL(value);
    if(url.protocol!=="https:"||!url.hostname||url.username||url.password)return null;
    url.hash="";
    for(const key of [...url.searchParams.keys()])if(/^utm_/i.test(key)||["fbclid","gclid","mc_cid","mc_eid"].includes(key.toLowerCase()))url.searchParams.delete(key);
    url.searchParams.sort();
    if(url.pathname.length>1)url.pathname=url.pathname.replace(/\/+$/g,"");
    return url.toString();
  }catch{return null;}
}
