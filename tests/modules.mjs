import fs from 'node:fs';
import ts from 'typescript';
import { webcrypto } from 'node:crypto';
globalThis.crypto ??= webcrypto;
const compile=path=>ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
const url=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
const programURL=url(compile('src/programs.ts'));
const sessionURL=url(compile('src/sessions.ts'));
export const p=await import(programURL);
export const sessions=await import(sessionURL);
export const storage=await import(url(compile('src/storage.ts')
 .replace("'./programs'",JSON.stringify(programURL))
 .replace("'./sessions'",JSON.stringify(sessionURL))));
export const workouts=await import(url(compile('src/workouts.ts').replace("'./programs'",JSON.stringify(programURL))));
