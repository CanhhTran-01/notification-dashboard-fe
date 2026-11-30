import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';

const source = readFileSync(new URL('../src/api/errors.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { ApiError, cleanBackendMessage, explainApiError, fallbackMessage } =
  await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);

const failure = (operation, code, message = 'Backend detail') =>
  new ApiError(operation, message, 400, code);

test('validation keeps backend field and accepted enum values', () => {
  const message = 'source: giá trị không hợp lệ. Chấp nhận: IDENTITY_SERVICE, EDUHUB_SERVICE, GLOBAL';
  assert.equal(explainApiError(failure('Không thể tải danh sách', 1001, message)), `${message} (1001)`);
});

test('admin actions give distinct recovery guidance for business codes', () => {
  for (const [code, expected] of [
    [1002, 'hợp đồng event'],
    [2002, 'tải lại chi tiết'],
    [2005, 'Tải lại DLQ'],
    [2008, 'JSON, source và eventType'],
    [2009, 'eventId và kênh'],
    [2010, 'đồng hồ BE'],
    [2012, 'DRAFT/PENDING'],
    [4000, 'RabbitMQ'],
    [1000, 'Hệ thống đang gặp lỗi'],
  ]) {
    const explanation = explainApiError(failure('Không thể thao tác', code));
    assert.match(explanation, new RegExp(expected));
    assert.ok(explanation.includes(`(${code})`));
  }
});

test('unknown business code keeps a safe backend message', () => {
  assert.equal(explainApiError(failure('Không thể tải', 2999, 'Kiểm tra khóa')), 'Kiểm tra khóa (2999)');
});

test('proxy HTML, stack traces and SQL are never used as backend toast text', () => {
  assert.equal(cleanBackendMessage('<html>Bad Gateway</html>'), null);
  assert.equal(cleanBackendMessage('at io.service.Method(File.java:42)'), null);
  assert.equal(cleanBackendMessage('java.lang.IllegalStateException: failed'), null);
  assert.equal(cleanBackendMessage('SELECT secret FROM users'), null);
});

test('transport and proxy failures include recovery guidance without a business code', () => {
  assert.match(fallbackMessage(null, 'Tạo bản nháp', true, true), /Tải lại dữ liệu.*trước khi gửi lại/);
  assert.match(fallbackMessage(null, 'Tải thống kê'), /Chưa kết nối được BE/);
  assert.match(fallbackMessage(503, 'Tải thống kê'), /HTTP 503/);
});
