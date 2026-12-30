'use strict';
// Loaded only in the child being tested. The parent waits for fd 3, checks
// that this same child is stopped, and sends the actual SIGKILL.
const fs=require('node:fs');
require('node:diagnostics_channel').subscribe('love.checkout.commit',event=>{
  const key=event.action+'-'+event.phase;
  if(key!==process.env.LOVE_TEST_CHECKPOINT)return;
  fs.writeSync(3,JSON.stringify(event)+'\n');
  process.kill(process.pid,'SIGSTOP');
});
