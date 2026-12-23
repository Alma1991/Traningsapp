import fs from 'node:fs';
import ts from 'typescript';
import { webcrypto } from 'node:crypto';
globalThis.crypto ??= webcrypto;
const compile=path=>ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
const url=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
const wodURL=url(compile('src/wod.ts'));
export const wod=await import(wodURL);
const programURL=url(compile('src/programs.ts').replace("'./wod'",JSON.stringify(wodURL)));
const sessionURL=url(compile('src/sessions.ts'));
const activityURL=url(compile('src/activities.ts').replace("'./sessions'",JSON.stringify(sessionURL)));
export const activities=await import(activityURL);
export const p=await import(programURL);
export const sessions=await import(sessionURL);
export const storage=await import(url(compile('src/storage.ts')
 .replace("'./wod'",JSON.stringify(wodURL))
 .replace("'./activities'",JSON.stringify(activityURL))
 .replace("'./programs'",JSON.stringify(programURL))
 .replace("'./sessions'",JSON.stringify(sessionURL))));
export const workouts=await import(url(compile('src/workouts.ts')
 .replace("'./activities'",JSON.stringify(activityURL))
 .replace("'./programs'",JSON.stringify(programURL))));
