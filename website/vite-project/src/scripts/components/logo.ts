function main() {
    const logos = document.querySelectorAll('.logo-container');
    if (logos.length <= 0) {
        console.error("element not found: .logo-container");
        return;
    }

    for (const logo of logos) {
        logo.addEventListener("click", () => {
            window.location.replace("./index.html");
        })
    }
}


main();