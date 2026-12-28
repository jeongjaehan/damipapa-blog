// 한국어가 원문이다. 이 객체의 키 집합이 곧 메시지 타입이고, en/ja/zh 는 빠짐없이 채워야 컴파일된다.
export const ko = {
  // 사이트
  'site.title': '다미파파의 블로그',
  'site.description': '개발, 기술, 일상에 대한 이야기를 공유합니다.',
  'site.keywords': '블로그, 개발, 기술, Next.js, 프로그래밍',
  'site.author': '다미파파',

  // 메뉴·헤더·푸터
  'nav.home': '홈',
  'nav.profile': '프로필',
  'nav.inspirations': '영감',
  'nav.search': '검색',
  'nav.tags': '태그',
  'header.logout': '로그아웃',
  'footer.rss': 'RSS 구독',
  'header.language': '언어',

  // 공통
  'common.loading': '불러오는 중...',
  'common.viewCount': '조회 {count}',
  'common.backHome': '« 홈으로 돌아가기',
  'common.backHomePlain': '홈으로 돌아가기',
  'common.prev': '« 이전',
  'common.next': '다음 »',
  'common.private': '[비공개]',

  // 홈
  'home.posts': '글',
  'home.tagFilterTitle': '태그 검색 결과',
  'home.noResults': '검색 결과가 없어요',

  // 글
  'post.edited': '(수정됨: {date})',
  'post.noPosts': '포스트가 없습니다.',
  'post.noMore': '더 이상 포스트가 없습니다.',
  'post.metaFallbackTitle': '포스트',
  'post.noticeTranslated': 'AI가 번역한 글입니다. 오류가 있을 수 있어요.',
  'post.noticeNotTranslated': '아직 번역되지 않아 한국어 원문을 보여드려요.',
  'read.lessThanMin': '1분 미만',
  'read.minutes': '약 {minutes}분',
  'read.hours': '약 {hours}시간',
  'read.hoursMinutes': '약 {hours}시간 {minutes}분',
  'react.like': '좋아요',
  'react.dislike': '싫어요',
  'react.likeCount': '좋아요 {count}',
  'react.dislikeCount': '싫어요 {count}',
  'react.fail': '반응 등록에 실패했습니다',
  'share.label': '공유하기',
  'share.facebook': '페이스북',
  'share.linkedin': '링크드인',
  'share.copy': '링크 복사',
  'share.copied': '복사됨',
  'share.copyFail': '링크 복사에 실패했습니다',

  // 카테고리
  'cat.title': '카테고리',
  'cat.collapse': '접기',
  'cat.expand': '펼치기',
  'cat.none': '카테고리가 없습니다.',
  'cat.uncategorized': '미분류',
  'cat.uncategorizedDesc': '카테고리가 지정되지 않은 글',
  'cat.pageIntro': '총 {count}개의 포스트가 있습니다. 카테고리를 선택하여 관련 글을 확인하세요.',
  'cat.totalPosts': '총 {count}개의 포스트',
  'cat.errForbidden': '접근 권한이 없습니다',
  'cat.errNotFound': '카테고리를 찾을 수 없습니다',
  'cat.errLoad': '데이터를 불러오는데 실패했습니다',
  'cat.errCannotAccess': '이 카테고리에 접근할 수 없습니다.',

  // 태그
  'tags.title': '태그',
  'tags.intro': '많이 쓴 태그부터 정렬했어요. 태그를 클릭하면 관련 글을 볼 수 있습니다.',
  'tags.empty': '아직 등록된 태그가 없습니다.',
  'tags.postCount': '{count}편',
  'tags.top5': '인기 태그 Top 5',
  'tags.timesPercent': '{count}회 · {ratio}%',
  'tags.insights': '태그 인사이트',
  'tags.distinct': '전체 태그 수',
  'tags.distinctValue': '{count}개',
  'tags.totalUsage': '총 태그 사용량',
  'tags.totalUsageValue': '{count}회',
  'tags.mostMentioned': '가장 많이 언급된 태그',
  'tags.tipsTitle': '태그 활용 팁',
  'tags.tip1': '태그를 클릭하면 해당 주제의 글만 모아서 볼 수 있어요.',
  'tags.tip2': '태그 구름은 자동으로 최신 글 정보를 반영해 업데이트됩니다.',
  'tags.tip3': '새로운 태그를 추가하면 이곳에서 바로 확인할 수 있어요.',

  // 검색
  'search.title': '검색',
  'search.placeholder': '검색어를 입력하세요...',
  'search.button': '검색',
  'search.result': '"{keyword}" 검색 결과: {count}개',
  'search.none': '검색 결과가 없습니다',

  // 프로필
  'career.title': '프로필',
  'career.loadFail': '경력 정보를 불러올 수 없습니다.',
  'career.empty': '등록된 경력이 없습니다.',
  'career.current': '(재직중)',
  'career.present': '현재',
  'career.lessThanMonth': '1개월 미만',
  'career.months': '{months}개월',
  'career.years': '{years}년',
  'career.yearsMonths': '{years}년 {months}개월',
  'career.experience': '경력 {period}',
  'career.email': '이메일',
  'career.resume': '이력서',
  'career.story': '스토리',
  'career.resumeHint': '핵심 성과 위주로 요약된 이력입니다',
  'career.storyHint': '경험과 맥락을 담은 서술형 이력입니다',
  'career.metaTitle': '{name} 프로필',
  'career.metaDescription': '{name}의 개발 경력과 프로필을 확인하세요. {bio}로서의 성장 과정과 주요 프로젝트 경험을 소개합니다.',
  'career.metaKeywords': '{name}, 프로필, 개발자, {bio}, 경력, 이력서',
  'career.ogDescription': '{bio} {name}의 개발 경력과 프로젝트 경험을 확인하세요.',

  // 놀이터(프로젝트)

  // 영감
  'insp.title': '영감',
  'insp.intro': '요즘 보고 읽은 것 가운데 오래 남은 것들을 모아 둡니다.',
  'insp.headline': '요즘 저는 {tags}에 관한 것을 가장 많이 보고, 가장 자주 찾는 곳은 {source}입니다.',
  'insp.headlineNoSource': '요즘 저는 {tags}에 관한 것을 가장 많이 봅니다.',
  'insp.listSeparator': ', ',
  'insp.basis': '최근 석 달 동안 남긴 기록 {count}건으로 만든 문장입니다.',
  'insp.topics': '주제',
  'insp.sources': '자주 찾는 곳',
  'insp.videoAndText': '영상과 글',
  'insp.videoCount': '영상 {count}',
  'insp.textCount': '글 {count}',
  'insp.kindVideo': '영상',
  'insp.kindText': '글',
  'insp.onlyTag': '{tag} 주제만 보는 중',
  'insp.showAll': '전체 보기',
  'insp.none': '아직 기록이 없습니다.',
  'insp.metaTitle': '영감',
  'insp.ogTitle': '영감 | 다미파파의 블로그',

  // 이미지
  'image.open': '이미지 확대 보기',
  'image.close': '이미지 뷰어 닫기',
  'image.failed': '이미지를 불러올 수 없습니다',
  'diagram.error': '다이어그램 오류',
  'diagram.renderFail': '다이어그램 렌더링 중 오류가 발생했습니다.',
  'image.retry': '다시 시도해주세요',
} as const satisfies Record<string, string>

// 값은 문자열이면 되므로 리터럴 타입이 아니라 string 으로 넓힌다. 다른 언어가 같은 문장을 쓸 필요는 없다.
export type Messages = { [K in keyof typeof ko]: string }
