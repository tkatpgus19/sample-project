import React, { useState, useMemo, useCallback, useEffect } from 'react';

// 로컬 저장소에서 선택된 날짜 목록을 로드하는 함수
const loadSelectedDates = () => {
  if (typeof window !== 'undefined') {
    const storedDates = localStorage.getItem('selectedDates');
    if (storedDates) {
      try {
        // JSON 문자열을 배열로 파싱하여 Set으로 변환
        const dateArray = JSON.parse(storedDates);
        return new Set(dateArray);
      } catch (e) {
        console.error('Failed to parse selected dates from localStorage:', e);
      }
    }
  }
  return new Set();
};

// 로컬 저장소에서 누적된 총 금액을 로드하는 함수
const loadCumulativeTotal = () => {
  if (typeof window !== 'undefined') {
    const storedTotal = localStorage.getItem('cumulativeTotal');
    if (storedTotal) {
      // 숫자로 변환, 실패 시 0 반환
      return parseInt(storedTotal, 10) || 0;
    }
  }
  return 0;
};

// 유틸리티 함수: 특정 월의 날짜 배열을 생성합니다.
const getDaysInMonth = (year, month) => {
  const date = new Date(year, month, 1);
  const startDayOfWeek = date.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const days = [];

  // 이전 달의 공백 채우기
  for (let i = 0; i < startDayOfWeek; i++) {
    days.push(null);
  }

  // 현재 달의 날짜 채우기
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(i);
  }

  return days;
};

// 날짜를 YYYY-MM-DD 형식의 문자열로 변환하는 유틸리티
const formatDateKey = (year, month, day) => {
  // month는 0부터 시작하므로 1을 더해줍니다.
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
};

// 통화 형식(KRW)으로 포맷하는 유틸리티
const formatCurrency = (amount) => {
  return new Intl.NumberFormat('ko-KR', {
    style: 'currency',
    currency: 'KRW',
  }).format(amount);
};

const DAILY_REWARD = 5000; // 날짜당 획득 금액 (5,000원)

const App = () => {
  // 현재 날짜를 기준으로 초기 상태 설정
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());

  // 1. 선택된 날짜들 (현재 획득 금액 계산용)
  const [selectedDates, setSelectedDates] = useState(loadSelectedDates);
  // 2. 누적 금액 (납부 후 총 합계)
  const [cumulativeTotal, setCumulativeTotal] = useState(loadCumulativeTotal);

  // 선택된 날짜가 변경될 때마다 로컬 저장소에 저장
  useEffect(() => {
    // Set을 JSON 직렬화를 위해 배열로 변환
    const dateArray = Array.from(selectedDates);
    localStorage.setItem('selectedDates', JSON.stringify(dateArray));
  }, [selectedDates]);

  // 누적 금액이 변경될 때마다 로컬 저장소에 저장
  useEffect(() => {
    localStorage.setItem('cumulativeTotal', cumulativeTotal.toString());
  }, [cumulativeTotal]);

  // 현재 달의 날짜 배열 계산
  const days = useMemo(() => getDaysInMonth(currentYear, currentMonth), [currentYear, currentMonth]);

  // 현재 기간 동안의 총 금액 계산 (납부 전 금액)
  const currentTotalAmount = useMemo(() => {
    return selectedDates.size * DAILY_REWARD;
  }, [selectedDates.size]);

  // 납부 버튼 핸들러
  const handlePay = useCallback(() => {
    if (currentTotalAmount === 0) {
      // alert() 사용 불가 규칙에 따라 콘솔에만 기록
      console.log('납부할 금액이 없습니다.');
      return;
    }

    // 1. 현재 금액을 누적 금액에 추가
    setCumulativeTotal((prevTotal) => prevTotal + currentTotalAmount);

    // 2. 현재 선택된 날짜 (금액) 초기화
    setSelectedDates(new Set());

    console.log(
      `Successfully paid ${formatCurrency(currentTotalAmount)}. New cumulative total: ${formatCurrency(
        cumulativeTotal + currentTotalAmount
      )}`
    );
  }, [currentTotalAmount, cumulativeTotal]); // currentTotalAmount는 useMemo로 계산되므로, selectedDates에 종속적임.

  // 달력 헤더에 표시할 월 이름 (한국어)
  const monthNames = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];

  // 요일 이름 (일요일부터 시작)
  const dayNames = ['일', '월', '화', '수', '목', '금', '토'];

  // 이전 달로 이동
  const goToPreviousMonth = useCallback(() => {
    setCurrentMonth((prevMonth) => {
      if (prevMonth === 0) {
        setCurrentYear((prevYear) => prevYear - 1);
        return 11;
      }
      return prevMonth - 1;
    });
  }, []);

  // 다음 달로 이동
  const goToNextMonth = useCallback(() => {
    setCurrentMonth((prevMonth) => {
      if (prevMonth === 11) {
        setCurrentYear((prevYear) => prevYear + 1);
        return 0;
      }
      return prevMonth + 1;
    });
  }, []);

  // 날짜 클릭 핸들러: 선택 상태를 토글합니다.
  const handleDateClick = useCallback(
    (day) => {
      if (day === null) return;

      const dateKey = formatDateKey(currentYear, currentMonth, day);

      setSelectedDates((prevDates) => {
        const newDates = new Set(prevDates);
        if (newDates.has(dateKey)) {
          newDates.delete(dateKey); // 해제
        } else {
          newDates.add(dateKey); // 선택
        }
        return newDates;
      });
    },
    [currentYear, currentMonth]
  );

  return (
    <>
      {/* 순수 CSS 스타일 정의 */}
      <style>
        {`
          /*
           * 전역 스타일 및 반응형 레이아웃
           * min-height: 100vh로 전체 화면을 덮고, flexbox를 사용하여 완벽한 중앙 정렬을 시도합니다.
           */
          .calendar-page {
            min-height: 100vh;
            background-color: #f9fafb; /* gray-50 */
            display: flex;
            justify-content: center;
            align-items: center; /* 수직 중앙 정렬 */
            padding: 1rem;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif;
          }
          
          /* 큰 화면에서는 콘텐츠가 상단에서 시작하도록 다시 조정 */
          @media (min-width: 640px) {
            .calendar-page {
              align-items: flex-start; /* 데스크톱에서는 상단 정렬로 변경 */
              padding: 2rem; /* sm:p-8 */
            }
          }

          .calendar-app-container {
            width: 100%;
            max-width: 56rem; /* 데스크톱에서 최대 너비 제한 */
            background-color: white;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25); /* shadow-2xl */
            border-radius: 0.75rem; /* rounded-xl */
            padding: 1.5rem; /* 모바일 기본 패딩 */
            border: 1px solid #f3f4f6; /* border border-gray-100 */
          }
          
          @media (min-width: 640px) {
            .calendar-app-container {
              padding: 2.5rem; /* sm:p-10 */
            }
          }

          /* 헤더 및 타이틀 */
          .app-title {
            font-size: 1.875rem; /* text-3xl */
            font-weight: 800; /* font-extrabold */
            color: #4f46e5; /* indigo-700 */
            margin-bottom: 1.5rem; /* mb-6 */
            text-align: center;
          }

          .app-subtitle {
             color: #6b7280; /* gray-500 */
             margin-bottom: 2rem; /* mb-8 */
             text-align: center;
          }

          .calendar-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 1.5rem;
          }

          .month-display {
            font-size: 1.875rem; /* text-3xl */
            font-weight: 700; /* font-bold */
            color: #1f2937; /* gray-800 */
          }

          .nav-button {
            padding: 0.5rem;
            border-radius: 9999px; /* rounded-full */
            color: #4f46e5; /* indigo-600 */
            background-color: transparent;
            border: none;
            cursor: pointer;
            transition: all 0.15s ease-in-out;
            /* 모바일 터치 타겟 크기 확보 */
            min-width: 44px;
            min-height: 44px;
          }

          .nav-button:hover {
            background-color: #eef2ff; /* indigo-50 */
          }
          
          /* 요일 이름 */
          .day-names {
            display: grid;
            grid-template-columns: repeat(7, 1fr);
            text-align: center;
            font-size: 0.875rem; /* text-sm */
            font-weight: 600; /* font-semibold */
            color: #6b7280; /* gray-500 */
            margin-bottom: 0.5rem; /* mb-2 */
          }

          .day-names > div {
            padding-top: 0.5rem;
            padding-bottom: 0.5rem;
            border-radius: 0.5rem; /* rounded-lg */
          }
          .day-names > div:first-child {
            color: #ef4444; /* text-red-500 (일요일) */
          }
          .day-names > div:last-child {
            color: #3b82f6; /* text-blue-500 (토요일) */
          }

          /* 날짜 그리드 */
          .date-grid {
            display: grid;
            grid-template-columns: repeat(7, 1fr);
            gap: 0.25rem; /* 모바일 갭 */
          }
          @media (min-width: 640px) {
            .date-grid {
              gap: 0.5rem; /* 데스크톱 갭 증가 */
            }
          }

          .date-cell-wrapper {
            /* 1:1 비율을 유지하여 날짜 셀이 항상 정사각형이 되도록 함 */
            aspect-ratio: 1 / 1;
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .date-button {
            width: 100%;
            height: 100%;
            font-size: 1.125rem; /* text-lg */
            font-weight: 500; /* font-medium */
            border-radius: 9999px; /* rounded-full */
            background-color: white;
            border: 1px solid transparent;
            cursor: pointer;
            transition: all 0.2s ease-in-out;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 0;
            /* 작은 화면에서 터치 타겟 크기를 확보하기 위한 최소 크기 설정 (CSS 그리드에 의해 대부분 제어됨) */
            min-width: 2rem;
            min-height: 2rem;
          }
          /* 버튼 크기 조정 (640px 이상) */
          @media (min-width: 640px) {
            .date-button {
                /* 데스크톱에서는 고정된 작은 크기로 설정하여 달력을 깔끔하게 유지 */
                width: 2.5rem; /* sm:w-10 */
                height: 2.5rem; /* sm:h-10 */
            }
          }

          /* 일반 날짜 텍스트 색상 */
          .date-button.text-red { color: #dc2626; } /* red-600 */
          .date-button.text-blue { color: #2563eb; } /* blue-600 */
          .date-button.text-default { color: #1f2937; } /* gray-800 */

          /* 호버 상태 */
          .date-button:not(.selected):hover {
            background-color: #e0e7ff; /* indigo-100 */
            color: #4338ca; /* indigo-700 */
          }

          /* 오늘 날짜 (선택되지 않은 경우) */
          .date-button.today:not(.selected) {
            border: 2px solid #6366f1; /* border-2 border-indigo-400 */
            font-weight: 700; /* font-bold */
          }

          /* 선택된 날짜 */
          .date-button.selected {
            background-color: #6366f1; /* indigo-500 */
            color: white;
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05); /* shadow-lg */
            transform: scale(1.05);
            /* 커스텀 링 효과 (box-shadow로 구현) */
            box-shadow: 0 0 0 4px rgba(165, 180, 252, 0.5), 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05); /* ring-4 ring-indigo-300 */
          }
          
          /* 선택 목록 및 금액 표시 컨테이너 */
          .selected-list-container {
            margin-top: 2.5rem; /* mt-10 */
            padding-top: 1.5rem; /* pt-6 */
            border-top: 1px solid #e5e7eb; /* border-t border-gray-200 */
          }

          .list-title {
            font-size: 1.25rem; /* text-xl */
            font-weight: 600; /* font-semibold */
            color: #374151; /* gray-700 */
            margin-bottom: 1rem; /* mb-4 */
          }
          
          /* 총 금액 표시 스타일 (현재 금액) */
          .current-total-display {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 0.75rem 0; /* py-3 */
            margin-bottom: 1rem; /* mb-4 */
            border-bottom: 2px solid #e0e7ff; /* light indigo border */
          }

          /* 누적 금액 표시 스타일 */
          .cumulative-display {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 0.5rem 1rem; /* 내부 패딩 추가 */
            margin-top: 1.5rem; /* mt-6 */
            margin-bottom: 1rem; /* mb-4 */
            border-top: 1px solid #e5e7eb; /* border-t gray-200 */
            border-bottom: 1px solid #e5e7eb; /* border-b gray-200 */
            background-color: #f3f4f6; /* gray-100 */
            border-radius: 0.5rem;
          }

          .cumulative-label {
            font-size: 1.125rem; /* text-lg */
            font-weight: 600; /* font-semibold */
            color: #4f46e5; /* indigo-600 */
          }

          .cumulative-amount {
            font-size: 1.625rem; /* slightly larger */
            font-weight: 800; /* font-extrabold */
            color: #3730a3; /* indigo-800 */
          }
          
          .total-label {
            font-size: 1rem; /* text-base */
            font-weight: 500; /* font-medium */
            color: #4b5563; /* gray-700 */
          }
          
          .current-amount {
            font-size: 1.5rem; /* text-2xl */
            font-weight: 700; /* font-bold */
            color: #10b981; /* green-500 */
          }
          
          .pay-button {
            background-color: #4f46e5; /* indigo-600 */
            color: white;
            padding: 0.75rem 1.5rem;
            border-radius: 0.5rem; /* rounded-lg */
            font-weight: 600;
            cursor: pointer;
            border: none;
            transition: background-color 0.2s;
            display: block; /* 전체 너비 사용 */
            width: 100%;
            margin-top: 1rem;
            font-size: 1.125rem; /* text-lg */
          }
          
          .pay-button:disabled {
            background-color: #9ca3af; /* gray-400 */
            cursor: not-allowed;
          }

          .pay-button:not(:disabled):hover {
            background-color: #3730a3; /* indigo-800 */
          }


          .tag-list {
            display: flex;
            flex-wrap: wrap;
            gap: 0.5rem; /* gap-2 */
          }

          .date-tag {
            padding: 0.25rem 0.75rem; /* px-3 py-1 */
            background-color: #e0e7ff; /* indigo-100 */
            color: #3730a3; /* indigo-800 */
            font-size: 0.875rem; /* text-sm */
            font-weight: 500; /* font-medium */
            border-radius: 9999px; /* rounded-full */
            box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06); /* shadow-md */
          }

          .no-selection {
            color: #9ca3af; /* gray-400 */
          }
        `}
      </style>

      {/* 달력 본문 */}
      <div className="calendar-page">
        <div className="calendar-app-container">
          <h1 className="app-title">🗓️ 날짜 선택 금액 계산기</h1>
          <p className="app-subtitle">
            선택된 날짜당 {formatCurrency(DAILY_REWARD)}이 적립됩니다. 납부 버튼을 누르면 누적 금액에 합산됩니다.
            (기록은 로컬에 저장됩니다.)
          </p>

          {/* 달력 헤더 (월/년도 표시 및 버튼) */}
          <div className="calendar-header">
            <button onClick={goToPreviousMonth} className="nav-button" aria-label="이전 달">
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
                style={{ width: '1.5rem', height: '1.5rem' }}
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path>
              </svg>
            </button>

            <div className="month-display">
              {currentYear}년 {monthNames[currentMonth]}
            </div>

            <button onClick={goToNextMonth} className="nav-button" aria-label="다음 달">
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
                style={{ width: '1.5rem', height: '1.5rem' }}
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path>
              </svg>
            </button>
          </div>

          {/* 요일 이름 */}
          <div className="day-names">
            {dayNames.map((day, index) => (
              <div key={day}>{day}</div>
            ))}
          </div>

          {/* 날짜 그리드 */}
          <div className="date-grid">
            {days.map((day, index) => {
              const dateKey = day !== null ? formatDateKey(currentYear, currentMonth, day) : null;
              const isSelected = day !== null && selectedDates.has(dateKey);
              const isToday =
                day !== null && dateKey === formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());

              const dayOfWeekIndex = index % 7;
              let dayTextColorClass = 'text-default';
              if (dayOfWeekIndex === 0) {
                dayTextColorClass = 'text-red';
              } else if (dayOfWeekIndex === 6) {
                dayTextColorClass = 'text-blue';
              }

              return (
                <div key={index} className="date-cell-wrapper">
                  {day !== null ? (
                    <button
                      onClick={() => handleDateClick(day)}
                      className={`
                        date-button 
                        ${dayTextColorClass}
                        ${isSelected ? 'selected' : ''}
                        ${isToday ? 'today' : ''}
                      `}
                      aria-label={`${currentYear}년 ${currentMonth + 1}월 ${day}일`}
                    >
                      {day}
                    </button>
                  ) : (
                    <div className="date-button" style={{ visibility: 'hidden' }}></div>
                  )}
                </div>
              );
            })}
          </div>

          {/* 누적 금액 표시 */}
          <div className="cumulative-display">
            <span className="cumulative-label">💰 총 누적 납부 금액:</span>
            <span className="cumulative-amount">{formatCurrency(cumulativeTotal)}</span>
          </div>

          {/* 선택된 날짜 목록 및 금액 표시 */}
          <div className="selected-list-container">
            <h3 className="list-title">📅 현재 기간 선택 ({selectedDates.size}일)</h3>

            {/* 현재 총 금액 표시 */}
            <div className="current-total-display">
              <span className="total-label">현재 적립 금액:</span>
              <span className="current-amount">{formatCurrency(currentTotalAmount)}</span>
            </div>

            {/* 납부 버튼 */}
            <button onClick={handlePay} className="pay-button" disabled={currentTotalAmount === 0}>
              {currentTotalAmount > 0
                ? `${formatCurrency(currentTotalAmount)} 납부하고 금액 초기화`
                : '납부할 금액이 없습니다'}
            </button>

            <h3 className="list-title" style={{ marginTop: '2rem' }}>
              선택된 날짜 목록
            </h3>
            <div className="tag-list">
              {/* Set을 배열로 변환하고 정렬하여 보여줍니다. */}
              {Array.from(selectedDates)
                .sort()
                .map((dateKey) => (
                  <span key={dateKey} className="date-tag">
                    {dateKey}
                  </span>
                ))}
              {selectedDates.size === 0 && <p className="no-selection">선택된 날짜가 없습니다.</p>}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default App;
