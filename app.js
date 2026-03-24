// =============================================
// APP.JS — JavaScript da Landing Page
// Vanilla JS, sem dependências externas
// =============================================

document.addEventListener("DOMContentLoaded", () => {
  // ----- Progress bar de scroll -----
  const progressBar = document.getElementById("progress-bar");

  function updateProgressBar() {
    const scrollY = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const percent = maxScroll > 0 ? (scrollY / maxScroll) * 100 : 0;
    progressBar.style.width = percent + "%";
  }

  window.addEventListener("scroll", updateProgressBar, { passive: true });

  // ----- Navbar — background ao scrollar -----
  const navbar = document.getElementById("navbar");

  function updateNavbar() {
    if (window.scrollY > 50) {
      navbar.classList.add("scrolled");
    } else {
      navbar.classList.remove("scrolled");
    }
  }

  window.addEventListener("scroll", updateNavbar, { passive: true });

  // ----- Navbar — menu mobile toggle -----
  const navToggle = document.getElementById("nav-toggle");
  const navLinks = document.getElementById("nav-links");

  if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
      navLinks.classList.toggle("open");
    });

    // Fechar menu ao clicar em um link
    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navLinks.classList.remove("open");
      });
    });
  }

  // ----- Scroll Reveal com IntersectionObserver -----
  const revealElements = document.querySelectorAll(".reveal");
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  revealElements.forEach((el) => revealObserver.observe(el));

  // ----- Contador animado -----
  const counters = document.querySelectorAll("[data-count]");
  const counterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.5 }
  );

  counters.forEach((el) => counterObserver.observe(el));

  function animateCounter(el) {
    const target = parseInt(el.getAttribute("data-count"), 10);
    const duration = 1800; // ms
    const stepTime = 20;
    const totalSteps = duration / stepTime;
    const increment = target / totalSteps;
    let current = 0;

    const interval = setInterval(() => {
      current += increment;
      if (current >= target) {
        current = target;
        clearInterval(interval);
      }
      el.textContent = Math.floor(current).toLocaleString("pt-BR");
    }, stepTime);
  }

  // ----- Smooth scroll para links âncora -----
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      const targetId = link.getAttribute("href");
      if (targetId === "#") return;
      const targetEl = document.querySelector(targetId);
      if (targetEl) {
        e.preventDefault();
        targetEl.scrollIntoView({ behavior: "smooth" });
      }
    });
  });

  // ----- Máscara de telefone -----
  const telefoneInput = document.getElementById("telefone");

  if (telefoneInput) {
    telefoneInput.addEventListener("input", () => {
      let v = telefoneInput.value.replace(/\D/g, ""); // Remover não-dígitos
      if (v.length > 11) v = v.slice(0, 11);

      // Aplicar máscara progressiva: (XX) XXXXX-XXXX
      if (v.length > 7) {
        v = `(${v.slice(0, 2)}) ${v.slice(2, 7)}-${v.slice(7)}`;
      } else if (v.length > 2) {
        v = `(${v.slice(0, 2)}) ${v.slice(2)}`;
      } else if (v.length > 0) {
        v = `(${v}`;
      }

      telefoneInput.value = v;
    });
  }

  // ----- Validação de campos do formulário -----
  function validateField(input, groupId) {
    const group = document.getElementById(groupId);
    if (!group) return false;

    const value = input.value.trim();
    let isValid = true;

    if (!value) {
      isValid = false;
    } else if (input.type === "email") {
      // Validação de e-mail por regex
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      isValid = emailRegex.test(value);
    } else if (input.id === "telefone") {
      // Pelo menos 10 dígitos no telefone
      const digits = value.replace(/\D/g, "");
      isValid = digits.length >= 10;
    }

    if (!isValid) {
      group.classList.add("has-error");
      input.classList.add("error");
    } else {
      group.classList.remove("has-error");
      input.classList.remove("error");
    }

    return isValid;
  }

  // Eventos de validação nos campos
  const formFields = [
    { input: "nome", group: "group-nome" },
    { input: "email", group: "group-email" },
    { input: "telefone", group: "group-telefone" },
  ];

  formFields.forEach(({ input: inputId, group }) => {
    const input = document.getElementById(inputId);
    if (!input) return;

    // Validar ao sair do campo (blur)
    input.addEventListener("blur", () => {
      validateField(input, group);
    });

    // Revalidar em tempo real se o campo já tiver erro
    input.addEventListener("input", () => {
      const groupEl = document.getElementById(group);
      if (groupEl && groupEl.classList.contains("has-error")) {
        validateField(input, group);
      }
    });
  });

  // ----- Envio assíncrono do formulário -----
  const form = document.getElementById("lead-form");
  const btnSubmit = document.getElementById("btn-submit");

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      // Validar todos os campos
      let allValid = true;
      formFields.forEach(({ input: inputId, group }) => {
        const input = document.getElementById(inputId);
        if (!validateField(input, group)) {
          allValid = false;
        }
      });

      if (!allValid) return;

      // Ativar estado de loading
      btnSubmit.classList.add("loading");
      btnSubmit.disabled = true;

      // Disparar pixel de rastreamento de submit
      new Image().src = "/track?event=form_submit&page=home&t=" + Date.now();

      try {
        const formData = new URLSearchParams(new FormData(form));
        const response = await fetch("/submit", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: formData,
          redirect: "follow",
        });

        if (response.redirected) {
          showToast("Dados enviados com sucesso! Redirecionando...", false);
          setTimeout(() => {
            window.location.href = response.url;
          }, 800);
        } else if (response.ok) {
          showToast("Dados enviados com sucesso!", false);
          form.reset();
        } else {
          showToast("Erro ao enviar. Tente novamente.", true);
        }
      } catch (err) {
        showToast("Erro de conexão. Verifique sua internet.", true);
      } finally {
        btnSubmit.classList.remove("loading");
        btnSubmit.disabled = false;
      }
    });
  }

  // ----- Toast notification -----
  const toast = document.getElementById("toast");
  let toastTimeout = null;

  function showToast(msg, isError) {
    if (!toast) return;

    toast.textContent = msg;
    toast.style.borderColor = isError ? "#ef4444" : "var(--primary)";
    toast.style.color = isError ? "#fca5a5" : "var(--text)";
    toast.classList.add("show");

    // Limpar timeout anterior se existir
    if (toastTimeout) clearTimeout(toastTimeout);

    toastTimeout = setTimeout(() => {
      toast.classList.remove("show");
    }, 4000);
  }

  // ----- Rastreamento de scroll até o formulário -----
  const formSection = document.getElementById("formulario");

  if (formSection) {
    let formTracked = false;
    const formObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !formTracked) {
            formTracked = true;
            // Disparar pixel uma única vez
            new Image().src = "/track?event=scroll_form&page=home&t=" + Date.now();
            formObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.3 }
    );

    formObserver.observe(formSection);
  }
});
