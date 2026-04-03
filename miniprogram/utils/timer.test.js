const { createTimer, formatTime } = require('./timer');

describe('formatTime', () => {
  test('formats 0 seconds as "0:00"', () => {
    expect(formatTime(0)).toBe('0:00');
  });

  test('pads seconds to 2 digits', () => {
    expect(formatTime(5)).toBe('0:05');
    expect(formatTime(65)).toBe('1:05');
  });

  test('formats full minutes correctly', () => {
    expect(formatTime(60)).toBe('1:00');
    expect(formatTime(120)).toBe('2:00');
  });

  test('formats mixed minutes and seconds', () => {
    expect(formatTime(90)).toBe('1:30');
    expect(formatTime(125)).toBe('2:05');
    expect(formatTime(300)).toBe('5:00');
    expect(formatTime(599)).toBe('9:59');
  });

  test('handles large values', () => {
    expect(formatTime(3600)).toBe('60:00');
  });

  test('treats negative values as 0', () => {
    expect(formatTime(-1)).toBe('0:00');
    expect(formatTime(-100)).toBe('0:00');
  });
});

describe('createTimer', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('getRemaining returns totalSeconds before start', () => {
    const timer = createTimer(60, jest.fn(), jest.fn());
    expect(timer.getRemaining()).toBe(60);
  });

  test('start begins countdown and calls onTick each second', () => {
    const onTick = jest.fn();
    const timer = createTimer(10, onTick, jest.fn());

    timer.start();
    jest.advanceTimersByTime(3000);

    expect(onTick).toHaveBeenCalledTimes(3);
    expect(onTick).toHaveBeenNthCalledWith(1, 9);
    expect(onTick).toHaveBeenNthCalledWith(2, 8);
    expect(onTick).toHaveBeenNthCalledWith(3, 7);
    expect(timer.getRemaining()).toBe(7);

    timer.stop();
  });

  test('calls onTimeout when time runs out', () => {
    const onTimeout = jest.fn();
    const timer = createTimer(3, jest.fn(), onTimeout);

    timer.start();
    jest.advanceTimersByTime(3000);

    expect(onTimeout).toHaveBeenCalledTimes(1);
    expect(timer.getRemaining()).toBe(0);
  });

  test('pause stops the countdown', () => {
    const onTick = jest.fn();
    const timer = createTimer(10, onTick, jest.fn());

    timer.start();
    jest.advanceTimersByTime(2000);
    timer.pause();

    const callsAfterPause = onTick.mock.calls.length;
    jest.advanceTimersByTime(3000);

    expect(onTick).toHaveBeenCalledTimes(callsAfterPause);
    expect(timer.getRemaining()).toBe(8);
  });

  test('resume continues the countdown after pause', () => {
    const onTick = jest.fn();
    const timer = createTimer(10, onTick, jest.fn());

    timer.start();
    jest.advanceTimersByTime(2000);
    timer.pause();
    timer.resume();
    jest.advanceTimersByTime(2000);

    expect(timer.getRemaining()).toBe(6);

    timer.stop();
  });

  test('stop clears the interval completely', () => {
    const onTick = jest.fn();
    const timer = createTimer(10, onTick, jest.fn());

    timer.start();
    jest.advanceTimersByTime(2000);
    timer.stop();

    const callsAfterStop = onTick.mock.calls.length;
    jest.advanceTimersByTime(5000);

    expect(onTick).toHaveBeenCalledTimes(callsAfterStop);
  });

  test('start resets remaining to totalSeconds', () => {
    const timer = createTimer(10, jest.fn(), jest.fn());

    timer.start();
    jest.advanceTimersByTime(3000);
    expect(timer.getRemaining()).toBe(7);

    timer.stop();
    timer.start();
    expect(timer.getRemaining()).toBe(10);

    timer.stop();
  });

  test('multiple start calls do not create multiple intervals', () => {
    const onTick = jest.fn();
    const timer = createTimer(10, onTick, jest.fn());

    timer.start();
    timer.start(); // should be ignored
    jest.advanceTimersByTime(1000);

    expect(onTick).toHaveBeenCalledTimes(1);

    timer.stop();
  });

  test('pause when not running is a no-op', () => {
    const timer = createTimer(10, jest.fn(), jest.fn());
    timer.pause(); // should not throw
    expect(timer.getRemaining()).toBe(10);
  });

  test('resume when already running is a no-op', () => {
    const onTick = jest.fn();
    const timer = createTimer(10, onTick, jest.fn());

    timer.start();
    timer.resume(); // should be ignored since already running
    jest.advanceTimersByTime(1000);

    expect(onTick).toHaveBeenCalledTimes(1);

    timer.stop();
  });
});
