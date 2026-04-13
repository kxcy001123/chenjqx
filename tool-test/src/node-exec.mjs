import { spawn } from 'node:child_process';
const command = 'node -v';
const cwd = process.cwd();

// 解析命令行参数
const [cmd,...args] = command.split(' ');

const child = spawn(cmd, args, { 
    cwd,
    stdio: 'inherit',
    shell: true
 });

 let errorMsg = '';

 child.on('error', (err) => {
     errorMsg = err.message;
 });

 child.on('close', (code) => {
     if (code !== 0) {
         console.error(`Command failed with exit code ${code}: ${errorMsg}`);
     }
    // process.exit(code);
 });