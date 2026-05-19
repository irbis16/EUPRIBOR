document.addEventListener("DOMContentLoaded", function () {
  const form = document.getElementById("analog-form_main");

  if (!form) return;

  const moreButton = form.querySelector(".js-analogues-more");
  const extraBlock = document.getElementById("analogues-extra");

  const fileInput = document.getElementById("analog-file_main");
  const fileText = form.querySelector(".js-file-text");
  let fileList = form.querySelector(".js-file-list");

  const phoneField = form.querySelector('input[name="phone"]');

  const allowedExtensions = ["pdf", "jpg", "jpeg", "png", "webp"];
  const maxTotalFileSize = 10 * 1024 * 1024; // 10 МБ
  const maxFilesCount = 5;

  const fieldLimits = {
    name: 80,
    brand: 100,
    model: 150,
    equipment_type: 150,
    email: 120,
    quantity: 50,
    params: 1500,
    comment: 1500,
  };

  let selectedFiles = [];

  // Если контейнера списка файлов нет в HTML — создаём его автоматически
  if (fileInput && !fileList) {
    fileList = document.createElement("div");
    fileList.className = "form__file-list js-file-list";

    const fileField = fileInput.closest(".form__field");
    const hint = fileField ? fileField.querySelector(".form__hint") : null;

    if (hint) {
      hint.insertAdjacentElement("beforebegin", fileList);
    } else if (fileField) {
      fileField.appendChild(fileList);
    }
  }

  // Убираем multiple, чтобы пользователь выбирал файлы по одному
  if (fileInput) {
    fileInput.removeAttribute("multiple");
  }

  // Проставляем maxlength из JS, чтобы не бегать по HTML руками
  Object.keys(fieldLimits).forEach(function (fieldName) {
    const field = form.querySelector('[name="' + fieldName + '"]');

    if (field) {
      field.setAttribute("maxlength", fieldLimits[fieldName]);
    }
  });

  // Раскрытие дополнительных полей
  if (moreButton && extraBlock) {
    moreButton.addEventListener("click", function () {
      const isOpen = moreButton.classList.toggle("is-open");

      extraBlock.hidden = !isOpen;
      moreButton.setAttribute("aria-expanded", isOpen ? "true" : "false");

      const icon = moreButton.querySelector(".form__more-icon");

      if (icon) {
        icon.textContent = isOpen ? "−" : "+";
      }
    });
  }

  // Маска телефона +7
  if (phoneField) {
    const phonePrefix = "+7 ";

    phoneField.addEventListener("focus", function () {
      if (!phoneField.value.trim()) {
        phoneField.value = phonePrefix;
      }
    });

    phoneField.addEventListener("input", function () {
      let digits = phoneField.value.replace(/\D/g, "");

      if (digits.charAt(0) === "7" || digits.charAt(0) === "8") {
        digits = digits.substring(1);
      }

      digits = digits.substring(0, 10);

      let result = phonePrefix;

      if (digits.length > 0) {
        result += digits.substring(0, 3);
      }

      if (digits.length >= 4) {
        result += " " + digits.substring(3, 6);
      }

      if (digits.length >= 7) {
        result += "-" + digits.substring(6, 8);
      }

      if (digits.length >= 9) {
        result += "-" + digits.substring(8, 10);
      }

      phoneField.value = result;
    });

    phoneField.addEventListener("blur", function () {
      if (phoneField.value.trim() === "+7") {
        phoneField.value = "";
      }
    });
  }

  // Очистка HTML/скриптов в текстовых полях
  form.addEventListener("input", function (event) {
    const field = event.target;

    if (!field.name) return;
    if (!(field.matches('input[type="text"]') || field.matches("textarea")))
      return;
    if (field.name === "phone") return;

    const maxLength = fieldLimits[field.name];

    if (maxLength && field.value.length > maxLength) {
      field.value = field.value.substring(0, maxLength);
    }
  });

  form.addEventListener(
    "blur",
    function (event) {
      const field = event.target;

      if (!field.name) return;
      if (!(field.matches('input[type="text"]') || field.matches("textarea")))
        return;
      if (field.name === "phone") return;

      field.value = cleanText(field.value, fieldLimits[field.name] || 1000);
    },
    true,
  );

  // Добавление файлов по одному
  if (fileInput) {
    fileInput.addEventListener("change", function () {
      clearFieldError(fileInput);

      const file =
        fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;

      if (!file) {
        renderFileList();
        return;
      }

      const checkResult = canAddFile(file);

      if (!checkResult.valid) {
        setFieldError(fileInput);
        setFileErrorText(checkResult.message);
        fileInput.value = "";
        renderFileList();
        return;
      }

      selectedFiles.push(file);

      fileInput.value = "";
      renderFileList();
      validateSelectedFiles();
    });
  }

  // Удаление файла из списка
  if (fileList) {
    fileList.addEventListener("click", function (event) {
      const removeButton = event.target.closest(".js-remove-file");

      if (!removeButton) return;

      const index = Number(removeButton.getAttribute("data-index"));

      if (!Number.isNaN(index)) {
        selectedFiles.splice(index, 1);
        clearFieldError(fileInput);
        renderFileList();
      }
    });
  }

  form.addEventListener("submit", function (event) {
    let isValid = true;

    clearAllErrors(form);

    sanitizeAllTextFields();

    const requiredFields = form.querySelectorAll("[required]");

    requiredFields.forEach(function (field) {
      if (field.type === "checkbox") {
        if (!field.checked) {
          isValid = false;
          setFieldError(field);
        }

        return;
      }

      if (field.name === "phone") {
        return;
      }

      if (!field.value.trim()) {
        isValid = false;
        setFieldError(field);
      }
    });

    if (phoneField) {
      const phoneValue = phoneField.value.trim();

      if (!phoneValue || phoneValue === "+7") {
        isValid = false;
        setFieldError(phoneField);
      } else if (!isValidPhone(phoneValue)) {
        isValid = false;
        setFieldError(phoneField);
      }
    }

    const emailField = form.querySelector('input[name="email"]');

    if (emailField && emailField.value.trim()) {
      emailField.value = cleanEmail(emailField.value);

      if (!isValidEmail(emailField.value)) {
        isValid = false;
        setFieldError(emailField);
      }
    }

    if (fileInput && selectedFiles.length && !validateSelectedFiles()) {
      isValid = false;
    }

    if (!isValid) {
      event.preventDefault();

      const firstError = form.querySelector(".is-error");

      if (firstError) {
        firstError.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }

      return;
    }

    // Перед отправкой кладём накопленные файлы обратно в input
    if (fileInput && selectedFiles.length) {
      syncFilesToInput(fileInput, selectedFiles);
    }
  });

  function cleanText(value, maxLength) {
    value = String(value || "");

    value = value
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
      .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
      .replace(/<[^>]*>/g, "")
      .replace(/javascript:/gi, "")
      .replace(/on\w+\s*=/gi, "")
      .replace(/[\u0000-\u001F\u007F]/g, "")
      .trim();

    if (maxLength && value.length > maxLength) {
      value = value.substring(0, maxLength);
    }

    return value;
  }

  function cleanEmail(value) {
    return String(value || "")
      .replace(/[\r\n]/g, "")
      .trim();
  }

  function sanitizeAllTextFields() {
    Object.keys(fieldLimits).forEach(function (fieldName) {
      if (fieldName === "phone") return;

      const field = form.querySelector('[name="' + fieldName + '"]');

      if (!field) return;

      if (field.matches('input[type="text"]') || field.matches("textarea")) {
        field.value = cleanText(field.value, fieldLimits[fieldName]);
      }

      if (field.matches('input[type="email"]')) {
        field.value = cleanEmail(field.value);
      }
    });
  }

  function isValidPhone(value) {
    const digits = value.replace(/\D/g, "");

    return digits.length === 11 && digits.charAt(0) === "7";
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
  }

  function canAddFile(file) {
    const extension = getFileExtension(file.name);

    if (selectedFiles.length >= maxFilesCount) {
      return {
        valid: false,
        message: "Можно прикрепить не более 5 файлов",
      };
    }

    if (!allowedExtensions.includes(extension)) {
      return {
        valid: false,
        message: "Допустимые форматы: pdf, jpg, jpeg, png, webp",
      };
    }

    const totalSize = getTotalFilesSize(selectedFiles) + file.size;

    if (totalSize > maxTotalFileSize) {
      return {
        valid: false,
        message: "Общий объём файлов не должен превышать 10 МБ",
      };
    }

    const alreadyAdded = selectedFiles.some(function (item) {
      return (
        item.name === file.name &&
        item.size === file.size &&
        item.lastModified === file.lastModified
      );
    });

    if (alreadyAdded) {
      return {
        valid: false,
        message: "Этот файл уже добавлен",
      };
    }

    return {
      valid: true,
      message: "",
    };
  }

  function validateSelectedFiles() {
    let isValid = true;
    let totalSize = 0;

    if (selectedFiles.length > maxFilesCount) {
      isValid = false;
      setFileErrorText("Можно прикрепить не более 5 файлов");
    }

    selectedFiles.forEach(function (file) {
      totalSize += file.size;

      const extension = getFileExtension(file.name);

      if (!allowedExtensions.includes(extension)) {
        isValid = false;
        setFileErrorText("Допустимые форматы: pdf, jpg, jpeg, png, webp");
      }
    });

    if (totalSize > maxTotalFileSize) {
      isValid = false;
      setFileErrorText("Общий объём файлов не должен превышать 10 МБ");
    }

    if (!isValid) {
      setFieldError(fileInput);
    } else {
      clearFieldError(fileInput);
    }

    return isValid;
  }

  function getFileExtension(fileName) {
    return String(fileName || "")
      .split(".")
      .pop()
      .toLowerCase();
  }

  function getTotalFilesSize(files) {
    return files.reduce(function (sum, file) {
      return sum + file.size;
    }, 0);
  }

  function renderFileList() {
    if (!fileText) return;

    if (!selectedFiles.length) {
      fileText.textContent = "Файлы не выбраны";

      if (fileList) {
        fileList.innerHTML = "";
      }

      return;
    }

    fileText.textContent =
      selectedFiles.length === 1
        ? "Выбран 1 файл"
        : "Выбрано файлов: " + selectedFiles.length;

    if (!fileList) return;

    fileList.innerHTML = selectedFiles
      .map(function (file, index) {
        return (
          '<div class="form__file-item">' +
          '<span class="form__file-name">' +
          escapeHtml(file.name) +
          "</span>" +
          '<span class="form__file-size">' +
          formatFileSize(file.size) +
          "</span>" +
          '<button type="button" class="form__file-remove js-remove-file" data-index="' +
          index +
          '">Удалить</button>' +
          "</div>"
        );
      })
      .join("");
  }

  function setFileErrorText(message) {
    if (!fileInput) return;

    const fileField = fileInput.closest(".form__field");
    const error = fileField ? fileField.querySelector(".form__error") : null;

    if (error && message) {
      error.textContent = message;
    }
  }

  function syncFilesToInput(input, files) {
    if (typeof DataTransfer === "undefined") return;

    const dataTransfer = new DataTransfer();

    files.forEach(function (file) {
      dataTransfer.items.add(file);
    });

    input.files = dataTransfer.files;
  }

  function formatFileSize(size) {
    if (size < 1024 * 1024) {
      return Math.ceil(size / 1024) + " КБ";
    }

    return (size / 1024 / 1024).toFixed(1).replace(".", ",") + " МБ";
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function setFieldError(field) {
    if (!field) return;

    const fieldWrapper =
      field.closest(".form__field") || field.closest(".form__agreement");

    if (fieldWrapper) {
      fieldWrapper.classList.add("is-error");
    }
  }

  function clearFieldError(field) {
    if (!field) return;

    const fieldWrapper =
      field.closest(".form__field") || field.closest(".form__agreement");

    if (fieldWrapper) {
      fieldWrapper.classList.remove("is-error");
    }
  }

  function clearAllErrors(parent) {
    parent.querySelectorAll(".is-error").forEach(function (item) {
      item.classList.remove("is-error");
    });
  }
});
