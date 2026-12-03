const iconRoot = '/public/assets/icons/';
let icons = {};
fetch(iconRoot + 'manifest.json')
  .then(response => response.json())
  .then(manifest => { icons = manifest; })
  .catch(() => {});

export function iconUrl(name) {
  return icons[name] ? iconRoot + encodeURIComponent(icons[name]) : '';
}
