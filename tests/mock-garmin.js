// Loaded only in the isolated test context and the standalone preview.
Number.prototype.toNumber = function () { return Math.trunc(this); };
Number.prototype.format = function () { return String(this).padStart(2, '0'); };
String.prototype.equals = function (other) { return String(this) === other; };
Array.prototype.size = function () { return this.length; };
Array.prototype.add = Array.prototype.push;
Array.prototype.remove = function (value) { this.splice(this.indexOf(value), 1); };

const mock = { epoch: 0, millis: 0, offset: 0, position: null, sensor: null, gps: null, current: null, hours: [] };
const Time = {
  now: () => new Time.Moment(mock.epoch),
  Moment: class { constructor(at) { this.value = () => at; } }
};
const Gregorian = {
  localMoment(location, moment) {
    return location.timeZone ? {timeZone: location.timeZone, moment} : null;
  },
  info(moment) {
    if (moment.timeZone) {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: moment.timeZone, hourCycle: 'h23', hour: '2-digit', minute: '2-digit',
        month: 'numeric', day: 'numeric'
      }).formatToParts(moment.moment.value() * 1000);
      const number = type => Number(parts.find(part => part.type === type).value);
      return {hour: number('hour'), min: number('minute'), month: number('month'), day: number('day')};
    }
    const date = new Date((moment.value() + mock.offset) * 1000);
    return { hour: date.getUTCHours(), min: date.getUTCMinutes(),
      month: date.getUTCMonth() + 1, day: date.getUTCDate() };
  }
};
const Timer = { Timer: class {
  start(callback, delay, repeating) {
    // Expose the independent tick and poll callbacks by their Monkey C names.
    this.slot = repeating || callback.name === 'singleStart' ? callback.name : 'oneShot';
    mock[this.slot] = callback;
    if (this.slot === 'poll') {
      mock.pollMs = delay;
      this.cancel = mock.schedulePoll?.(callback, delay);
    }
    if (this.slot === 'singleStart') {
      this.cancel = mock.scheduleSingleStart?.(callback, delay);
    }
    if (!repeating) mock.delay = delay;
  }
  stop() {
    this.cancel?.();
    this.cancel = null;
    if (this.slot) mock[this.slot] = null;
  }
}};
const WatchUi = { KEY_DOWN: 8, KEY_UP: 13, KEY_MENU: 7, requestUpdate() {} };
const View = { initialize() {} }, BehaviorDelegate = View, AppBase = View;
const Sensor = { enableSensorEvents(fn) { mock.sensor = fn; } };
Sensor.getInfo = () => ({accel: mock.accel == null ? null : Array.from(mock.accel)});
const Position = {
  getInfo: () => mock.position, QUALITY_LAST_KNOWN: 1, QUALITY_POOR: 2,
  LOCATION_DISABLE: 2, LOCATION_ONE_SHOT: 0,
  enableLocationEvents(type, fn) { mock.gps = fn; }
};
function fix(lat, lon, at, timeZone = null) {
  return { when: new Time.Moment(at), accuracy: 4, position: {
    timeZone,
    toDegrees: () => [lat, lon], toRadians: () => [lat * Solar.RAD, lon * Solar.RAD]
  }};
}
const System = { getTimer: () => mock.millis,
  getDeviceSettings: () => ({ distanceUnits: 1 }), UNIT_STATUTE: 1 };
const Weather = { getCurrentConditions: () => mock.current, getHourlyForecast: () => mock.hours };
const Graphics = { COLOR_WHITE: 0xffffff, COLOR_BLACK: 0, COLOR_TRANSPARENT: -1,
  FONT_XTINY: 14, FONT_TINY: 16, FONT_SMALL: 19, FONT_MEDIUM: 23, FONT_LARGE: 31 };
WatchUi.KEY_START = 18;
WatchUi.KEY_ENTER = 4;
const Storage = {getValue: key => mock[key] ?? null, setValue: (key,value) => {mock[key] = value;}};
Sensor.registerSensorDataListener = fn => { mock.rotation = fn; };
Sensor.unregisterSensorDataListener = () => { mock.rotation = null; };
Graphics.createBufferedBitmap = ({width,height}) => {
  const frame = mock.createBuffer(width,height);
  frame.isCached = () => !mock.evicted;
  return {get: () => frame};
};
Graphics.AffineTransform = class {
  moves = [];
  translate(x,y) { this.moves.push([x,y]); }
  rotate(angle) { this.angle = angle; }
};
