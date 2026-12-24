// Phosphor icons, written into every <i data-i="name">
import speaker from '@phosphor-icons/core/assets/bold/speaker-high-bold.svg?raw';
import skip from '@phosphor-icons/core/assets/bold/skip-forward-bold.svg?raw';
import globe from '@phosphor-icons/core/assets/bold/globe-bold.svg?raw';
import caret from '@phosphor-icons/core/assets/bold/caret-down-bold.svg?raw';
import sun from '@phosphor-icons/core/assets/bold/sun-bold.svg?raw';
import moon from '@phosphor-icons/core/assets/bold/moon-bold.svg?raw';
import up from '@phosphor-icons/core/assets/bold/arrow-up-bold.svg?raw';
import right from '@phosphor-icons/core/assets/bold/arrow-right-bold.svg?raw';
import out from '@phosphor-icons/core/assets/bold/arrow-up-right-bold.svg?raw';
import x from '@phosphor-icons/core/assets/bold/x-bold.svg?raw';
import play from '@phosphor-icons/core/assets/bold/play-bold.svg?raw';
import file from '@phosphor-icons/core/assets/bold/file-text-bold.svg?raw';
import down from '@phosphor-icons/core/assets/bold/download-simple-bold.svg?raw';
import linkedin from '@phosphor-icons/core/assets/bold/linkedin-logo-bold.svg?raw';
import github from '@phosphor-icons/core/assets/bold/github-logo-bold.svg?raw';
import mail from '@phosphor-icons/core/assets/bold/envelope-simple-bold.svg?raw';
import again from '@phosphor-icons/core/assets/bold/arrows-clockwise-bold.svg?raw';
import atom from '@phosphor-icons/core/assets/bold/atom-bold.svg?raw';

const SET = { speaker, skip, globe, caret, sun, moon, up, right, out, x, play, file, down, linkedin, github, mail, again, atom };
export const icons = (el = document) => el.querySelectorAll('i[data-i]').forEach((i) => { i.innerHTML = SET[i.dataset.i]; i.firstElementChild.setAttribute('aria-hidden', 'true'); });
