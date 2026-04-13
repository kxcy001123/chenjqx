import chalk from 'chalk';

// 演示换行的实现方式（类似我们之前的第一版）
function showSpinningProgress() {
  const frames = ['-', '\\', '|', '/'];
  let i = 0;
  
  return setInterval(() => {
    const frame = frames[i % frames.length];
    // 注意这里的 \n 会导致换行
    process.stdout.write('\r' + chalk.bgBlue(`\n 【AI 思考中${frame}】`));
    i++;
  }, 200);
}

// 演示不换行的实现方式（我们现在的版本）
function showProgressBar() {
  const barLength = 30;
  let progress = 0;
  
  return setInterval(() => {
    progress = (progress + 1) % (barLength + 1);
    const dots = '.'.repeat(progress);
    const spaces = ' '.repeat(barLength - progress);
    // 注意这里没有 \n，所以不会换行
    process.stdout.write('\r' + chalk.bgBlue(`【AI 思考中】[${dots}${spaces}]`));
  }, 150);
}

console.log("演示换行的进度显示：");
const spinningInterval = showSpinningProgress();
setTimeout(() => {
  clearInterval(spinningInterval);
  process.stdout.write('\r' + ' '.repeat(50) + '\r');
  console.log("换行演示结束\n");
  
  console.log("演示不换行的进度显示：");
  const progressBarInterval = showProgressBar();
  setTimeout(() => {
    clearInterval(progressBarInterval);
    process.stdout.write('\r' + ' '.repeat(50) + '\r');
    console.log("不换行演示结束");
  }, 3000);
}, 3000);