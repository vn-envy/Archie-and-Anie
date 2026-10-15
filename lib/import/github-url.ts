import {HttpError} from '../security/http.ts';

/** What people paste for a repository or a file in one, read the way they meant it: https://github.com/o/r,
 *  github.com/o/r (as the studio's placeholder shows it), www.github.com/o/r/, plain o/r, …/r.git,
 *  git@github.com:o/r.git and http:// links. Anything that is not github.com gets a 400 saying what to paste. */
export function githubUrl(input:string){
 let s=input.trim().replace(/^git@github\.com:/i,'github.com/');
 // owner/repo on its own: a GitHub owner name never has a dot, so gitlab.com/x is not read as one.
 if(/^[a-z0-9-]+\/[\w.-]+\/?$/i.test(s))s=`github.com/${s}`;
 if(!/^[a-z][a-z0-9+.-]*:\/\//i.test(s))s=`https://${s}`;
 let url:URL;try{url=new URL(s);}catch{throw new HttpError(400,'Enter a GitHub link such as github.com/owner/repo.');}
 if(!['https:','http:'].includes(url.protocol)||url.hostname.toLowerCase().replace(/^www\./,'')!=='github.com'||url.port||url.username||url.password)throw new HttpError(400,'Use a github.com repository or file URL.');
 const parts=url.pathname.split('/').filter(Boolean);if(parts[1])parts[1]=parts[1].replace(/\.git$/i,'');
 if(parts.length<2||!parts.slice(0,2).every(p=>/^[\w.-]+$/.test(p)&&p!=='.'&&p!=='..'))throw new HttpError(400,'Enter a valid GitHub repository URL, such as github.com/owner/repo.');
 return {owner:parts[0],repo:parts[1],parts};
}

/** What a GitHub API answer that is not OK actually means. A rate limit is a 429, or a 403 with no calls left
 *  (or a retry-after, the secondary limit), and is logged so the owner can see whether GITHUB_TOKEN is needed;
 *  any other 403 is access refused, 404 a missing or private repository, 409 an empty one. */
export function githubRefusal(response:Response,authenticated:boolean){
 const remaining=response.headers.get('x-ratelimit-remaining'),after=Number(response.headers.get('retry-after'))||0,reset=Number(response.headers.get('x-ratelimit-reset'))||0;
 if(response.status===429||(response.status===403&&(remaining==='0'||after>0))){
  const wait=Math.ceil((after||(reset?reset-Date.now()/1000:0))/60);
  console.warn({event:'github_rate_limited',status:response.status,authenticated,remaining,waitMinutes:wait>0?wait:null});
  return new HttpError(429,`GitHub’s limit for repository imports is used up${wait>0?` for about ${wait} minute${wait===1?'':'s'}`:' for now'}. Paste a direct link to the file instead, or upload the document.`,'github_rate_limited');
 }
 if(response.status===404)return new HttpError(404,'Repository not found. Check the owner and name; for a private repository, upload its architecture document instead.','github_not_found');
 if(response.status===403||response.status===451)return new HttpError(403,'GitHub refused access to this repository. For a private or restricted repository, upload its architecture document instead.','github_forbidden');
 if(response.status===409)return new HttpError(400,'This repository is empty. Push a README or an architecture document to it first, or upload the document.','github_empty');
 return new HttpError(502,response.status>=500?'GitHub is not answering right now. Try again in a minute, or upload the document instead.':`GitHub answered ${response.status}. Try again, or upload the document instead.`,'github_unavailable');
}
