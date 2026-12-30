import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

function formatLocalDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addLocalDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return formatLocalDate(d);
}

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

test('hủy lịch trong tương lai thì được', async () => {
  const tomorrow = addLocalDays(1);
  assert.equal((await app.book({date: tomorrow, title: 'Họp ngày mai', startTime: '09:00', endTime: '10:00'})).status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Họp ngày mai');

  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 200);
  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'cancelled');
});

test('hủy lịch ngày hôm qua bị từ chối 409 và vẫn giữ trạng thái booked', async () => {
  const yesterday = addLocalDays(-1);
  assert.equal((await app.book({date: yesterday, title: 'Họp hôm qua', startTime: '09:00', endTime: '10:00'})).status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Họp hôm qua');

  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 409);
  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'booked');
});

test('hủy lịch đã bắt đầu trong ngày hôm nay bị từ chối 409', async () => {
  const today = addLocalDays(0);
  assert.equal((await app.book({date: today, title: 'Họp đầu ngày', startTime: '00:00', endTime: '00:30'})).status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Họp đầu ngày');

  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 409);
  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'booked');
});

test('hủy các buổi còn lại chỉ hủy những buổi chưa bắt đầu', async () => {
  const sixDaysAgo = addLocalDays(-6);
  const created = await app.book({
    date: sixDaysAgo,
    title: 'Chuỗi qua hiện tại',
    startTime: '09:00',
    endTime: '10:00',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(created.status, 201);

  const series = (await app.listBookings()).filter((item) => item.seriesId === created.body.seriesId);
  assert.equal(series.length, 3);
  const [pastItem, futureItem1, futureItem2] = series;

  const response = await app.api(`/api/bookings/${pastItem.id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(response.status, 200);
  assert.deepEqual(response.body.cancelledIds, [futureItem1.id, futureItem2.id]);

  const updated = (await app.listBookings()).filter((item) => item.seriesId === created.body.seriesId);
  assert.equal(updated.find((item) => item.id === pastItem.id).status, 'booked');
  assert.equal(updated.find((item) => item.id === futureItem1.id).status, 'cancelled');
  assert.equal(updated.find((item) => item.id === futureItem2.id).status, 'cancelled');
});
