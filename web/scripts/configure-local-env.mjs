// Capture CLI credentials locally without echoing them into CI logs. Only loopback synthetic services are accepted.
import {execFile} from 'node:child_process';import {promisify} from 'node:util';import fs from 'node:fs/promises';import path from 'node:path';
const executable=path.resolve('node_modules/supabase/dist/supabase.js');
const {stdout}=await promisify(execFile)(process.execPath,[executable,'status','--output','json'],{windowsHide:true,maxBuffer:1024*1024});const status=JSON.parse(stdout);const url=new URL(status.API_URL);if(!['localhost','127.0.0.1'].includes(url.hostname)||!status.ANON_KEY)throw Error('Expected synthetic loopback Supabase credentials.');
await fs.writeFile('.env.local',['SCOUR_ENVIRONMENT=synthetic','SCOUR_APP_ORIGIN=http://127.0.0.1:3102','NEXT_PUBLIC_SUPABASE_URL='+url.href.replace(/\/$/,''),'NEXT_PUBLIC_SUPABASE_ANON_KEY='+status.ANON_KEY,'SCOUR_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres','SCOUR_ASSISTANT_PROVIDER=none',''].join('\n'));
console.log('Configured local synthetic environment; credentials were not printed.');
