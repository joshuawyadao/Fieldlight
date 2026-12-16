// Build an offline harness for this small Monkey C subset. Run the same source
// on a desktop with mocked Garmin APIs. This is not a general Monkey C compiler.
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
function portable(code) {
  return code.replace(/^import .*;$/gm, '')
    .replace(/(\d)d\b/g, '$1')
    .replace(/ as [A-Za-z.]+(?:<Array>)?\??/g, '')
    .replace(/:(\w+)\s*=>/g, '$1:')
    .replace(/method\(:(\w+)\)/g, '$1')
    .replace(/\(:test\)/g, '');
}

function translate(path) {
  return portable(read('../source/' + path + '.mc')).replace(
    /^(class|module) (\w+).*?\{([\s\S]*?)^\}/gm,
    (_, kind, name, body) => {
      const functions = [...body.matchAll(/^    function (\w+)\(/gm)].map(m => m[1]);
      const fields = [...body.matchAll(/^    (?:var|const) (\w+)/gm)].map(m => m[1]);
      const props = [...functions, ...fields.map(key => 'get ' + key + '(){return ' + key + '}')];
      if (kind === 'module') {
        return 'const ' + name + ' = (function(){' + body + '\nreturn {' + props + '};})();';
      }
      body = body.replace(/^    var (\w+);/gm, '    var $1 = null;');
      return 'function ' + name + '(...args){' + body +
        '\nconst self = {' + props + '}; self.initialize?.(...args); return self; }';
    });
}

export function application() {
  return [read('mock-garmin.js'), ...['Solar', 'FieldWeather', 'FieldGuide', 'FieldScreen',
    'CameraMode', 'FieldView', 'FieldlightApp'].map(translate)].join('\n');
}

export function cases() {
  const code = portable(['SolarTests.mc', 'WeatherTests.mc', 'GuideTests.mc', 'CameraTests.mc'].map(read).join('\n'));
  const names = [...code.matchAll(/^function (\w+Test)\(/gm)].map(m => m[1]);
  return code + '\n[' + names + '].map(fn => [fn.name,fn(null)])';
}
