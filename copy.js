const status = document.querySelector("#copy-status");

if (navigator.clipboard) {
  for (const button of document.querySelectorAll(".copy")) {
    button.hidden = false;
    button.addEventListener("click", async () => {
      const command = button.previousElementSibling.textContent;
      try {
        await navigator.clipboard.writeText(command);
        status.textContent = "Install command copied.";
        button.textContent = "Copied";
        window.setTimeout(() => { button.textContent = "Copy"; }, 1500);
      } catch {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(button.previousElementSibling);
        selection?.removeAllRanges();
        selection?.addRange(range);
        status.textContent = "Install command selected. Use your system copy shortcut.";
      }
    });
  }
}
