https://aistudio.google.com/apps

Ссылка на репозиторий с инструкциями:
https://github.com/s-smk17/peterhof-audioguide

Куда кидать большие файлы (если сюда не получается):
https://drive.google.com/drive/folders/16nrrDPeNV4jf9tApPiOMuhiQnBJLWK6t

Аудиофайлы: 
https://disk.yandex.ru/d/xKiNBSgTduUA1w/%D0%B0%D1%83%D0%B4%D0%B8%D0%BE%20%D0%BE%D1%81%D1%82%D0%B0%D0%BD%D0%BE%D0%B2%D0%BA%D0%B8%20%D0%BF%D0%BE%20%D0%BF%D0%BE%D1%80%D1%8F%D0%B4%D0%BA%D1%83

Веб-версия:
https://s-smk17.github.io/project-343/

Как загружать сюда файлы:
<img width="1792" height="944" alt="image_2026-11-18_16-34-55" src="https://github.com/user-attachments/assets/297e84f7-20fd-4ad2-89d5-c108c6d381db" />
<img width="1792" height="944" alt="image_2026-11-18_16-35-22" src="https://github.com/user-attachments/assets/eb9e7bc2-91cd-4739-ab6e-7eb209b4da78" />
<img width="1792" height="944" alt="image_2026-11-18_16-35-52" src="https://github.com/user-attachments/assets/fe1bf623-e710-4960-b260-edce8b05e106" />
<img width="1792" height="944" alt="image_2026-11-18_16-38-37" src="https://github.com/user-attachments/assets/755e2ad8-98d4-49c6-8e6e-b729b5c35a7d" />

## Лицензирование

Для оригинального кода веб-версии действует [лицензия MIT](LICENSE-MIT.txt) с 03.12.2026. Аудио и сторонние материалы в неё не входят. См. [область лицензирования](LICENSING.md).

[Лицензионное соглашение для пользователей (публичная оферта)](https://s-smk17.github.io/project-343/terms.html) — действует с 03.12.2026.

## Структура репозитория

- `fedor_andrey/`, `pic/`, `Pic(1)/`, `roman/`, `andrey/`, `sergey/` — прежние папки команды; пути не изменены.
- `web/` — техническая часть веб-аудиогида (код, оформление, иконки, документация и тесты). Подробнее: [web/README.md](web/README.md).
- `index.html` — вход на сайт; `sw.js` и `manifest.webmanifest` — установка и автономная работа; `terms.html` и `privacy.html` — публичные документы.
- `.github/workflows/` — автоматические проверки GitHub, вручную редактировать при обычной работе с аудио и фотографиями не нужно.

Для обновления медиа используйте прежние папки. Привязка записей и фотографий к точкам — `web/js/stops.js`.
