// 그 여행의 초대 링크 주소(경로와 쿼리만). 앱이 만드는 링크와 같은 모양이어야 한다.
exports.invitePath = (page, tripId) => page.evaluate(async (tid) => {
  const meta = JSON.parse(sessionStorage.getItem('__fb_stub_store__'))['trips/' + tid];
  return '/?join=' + tid + '&code=' + (meta.inviteCode || '');
}, tripId);
