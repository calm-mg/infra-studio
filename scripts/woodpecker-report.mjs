// 앞 단계가 남긴 JUnit 결과를 로그에 요약하고, 볼 파일(png, trace.zip)만 결과물 폴더로 옮긴다.
import { copyFileSync, existsSync, globSync, mkdirSync, readFileSync } from 'node:fs';

const entities = { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' };
const decode = (text) =>
  text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) =>
    hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(Number(dec)) : (entities[name] ?? all));

function summarize(label, file) {
  if (!existsSync(file)) {
    console.log(`${label}: 결과 없음 (앞 단계에서 멈춰 실행되지 않음)`);
    return { ran: false, failed: 0 };
  }
  const counts = { passed: 0, failed: 0, skipped: 0 };
  const failures = [];
  const testcase = /<testcase((?:\s+[\w:.-]+="[^"]*")*)\s*(?:\/>|>([\s\S]*?)<\/testcase>)/g;
  for (const [, attributes, body = ''] of readFileSync(file, 'utf8').matchAll(testcase)) {
    const attribute = (name) => decode(attributes.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1] ?? '');
    if (/<(failure|error)\b/.test(body)) {
      counts.failed += 1;
      failures.push(`  실패: ${attribute('classname')} > ${attribute('name')}`);
    } else if (/<skipped\b/.test(body)) counts.skipped += 1;
    else counts.passed += 1;
  }
  console.log(`${label}: 통과 ${counts.passed}, 실패 ${counts.failed}, 건너뜀 ${counts.skipped}`);
  for (const line of failures) console.log(line);
  return { ran: true, failed: counts.failed };
}

console.log('===== 테스트 결과 =====');
summarize('단위 테스트', 'artifacts/unit-junit.xml');
const browser = summarize('화면 테스트', 'artifacts/e2e-junit.xml');

// CI 서버가 결과물 폴더(/artifacts)와 주소(ARTIFACTS_URL)를 줄 때만 옮긴다.
const { ARTIFACTS_URL: url, CI_PIPELINE_NUMBER: number } = process.env;
if (browser.ran && url && existsSync('/artifacts')) {
  const [pattern, name] = browser.failed ? ['trace.zip', 'trace'] : ['roundtrip.png', 'roundtrip'];
  const files = globSync(`artifacts/playwright/**/${pattern}`).sort();
  if (!browser.failed && files.length === 0) throw new Error('화면 테스트는 통과했지만 roundtrip.png가 없습니다.');
  mkdirSync(`/artifacts/${number}`, { recursive: true });
  console.log('===== 볼 파일 =====');
  files.forEach((file, index) => {
    const target = `${number}/${name}-${index + 1}${pattern.slice(pattern.lastIndexOf('.'))}`;
    copyFileSync(file, `/artifacts/${target}`);
    console.log(`${file.split('/').at(-2)}\n  ${url}/${target}`);
  });
  if (browser.failed) console.log('trace 보기: npx playwright show-trace <위 주소>');
}
