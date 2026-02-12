document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('surveyForm');
    const surveyCountSpan = document.getElementById('survey-count');
    const exportBtn = document.getElementById('export-btn');
    const clearBtn = document.getElementById('clear-btn');
    const reportBtn = document.getElementById('report-btn');
    const reportContainer = document.getElementById('report-container');

    // Load initial count
    updateCount();

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const formData = new FormData(form);
        const data = {};

        // Convert FormData to standard object
        for (let [key, value] of formData.entries()) {
            data[key] = value;
        }

        // Add timestamp
        data.timestamp = new Date().toISOString();

        saveSurvey(data);
        form.reset();
        alert('Pesquisa salva com sucesso!');
        updateCount();
        reportContainer.classList.add('hidden'); // Hide report on new submission
    });

    exportBtn.addEventListener('click', () => {
        const surveys = getSurveys();
        if (surveys.length === 0) {
            alert('Nenhum dado para exportar.');
            return;
        }

        const headers = Object.keys(surveys[0]).join(',');

        const csvRows = surveys.map(row => {
            return Object.values(row).map(value => {
                const stringValue = String(value);
                const escaped = stringValue.replace(/"/g, '""');
                return `"${escaped}"`;
            }).join(',');
        });

        const csvContent = [headers, ...csvRows].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `pesquisa_paulista_${new Date().toISOString().slice(0, 10)}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    });

    clearBtn.addEventListener('click', () => {
        if (confirm('Tem certeza que deseja apagar TODOS os dados salvos?')) {
            localStorage.removeItem('surveys');
            updateCount();
            reportContainer.innerHTML = '';
            reportContainer.classList.add('hidden');
            alert('Dados apagados.');
        }
    });

    reportBtn.addEventListener('click', generateReport);

    function getSurveys() {
        return JSON.parse(localStorage.getItem('surveys') || '[]');
    }

    function saveSurvey(data) {
        const surveys = getSurveys();
        surveys.push(data);
        localStorage.setItem('surveys', JSON.stringify(surveys));
    }

    function updateCount() {
        const surveys = getSurveys();
        surveyCountSpan.textContent = surveys.length;
    }

    function generateReport() {
        const surveys = getSurveys();
        if (surveys.length === 0) {
            alert('Não há dados para gerar relatório.');
            return;
        }

        let html = `<h2>Relatório de Processamento</h2>
                    <p><strong>Total de Registros:</strong> ${surveys.length}</p>`;

        // Helper to count occurrences
        const countValues = (key) => {
            const counts = {};
            surveys.forEach(s => {
                const val = s[key] || 'Não respondeu';
                counts[val] = (counts[val] || 0) + 1;
            });
            return Object.entries(counts).sort((a, b) => b[1] - a[1]);
        };

        // Helper to count free text (normalized)
        const countText = (key) => {
            const counts = {};
            surveys.forEach(s => {
                let val = s[key];
                if (val && val.trim()) {
                    val = val.trim().toLowerCase(); // Normalize
                    // Capitalize first letter for display
                    val = val.charAt(0).toUpperCase() + val.slice(1);
                    counts[val] = (counts[val] || 0) + 1;
                }
            });
            return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5); // Top 5
        };

        // Define questions
        const approvalQuestions = [
            { id: 'q1', label: '1. Avaliação Lula' },
            { id: 'q2', label: '2. Avaliação Raquel Lyra' },
            { id: 'q3', label: '3. Avaliação Pref. Ramos' }
        ];

        const voteQuestions = [
            { id: 'q5', label: '5. Prefeito (Cenário 1)' },
            { id: 'q7', label: '7. Deputado Estadual (Estimulada)' },
            { id: 'q9', label: '9. Deputado Federal (Estimulada)' },
            { id: 'q10', label: '10. Senador' },
            { id: 'q11', label: '11. Governador' },
            { id: 'q12', label: '12. Presidente' },
            { id: 'q14', label: '14. Melhor Prefeito Histórico' }
        ];

        const textQuestions = [
            { id: 'q4', label: '4. Prefeito (Espontânea)' },
            { id: 'q6', label: '6. Dep. Estadual (Espontânea)' },
            { id: 'q8', label: '8. Dep. Federal (Espontânea)' },
            { id: 'q13', label: '13. Líder Político Admirado' }
        ];

        // Process Approval
        html += '<div class="report-section"><h3>Aprovação de Governo (Q1-Q3)</h3>';
        approvalQuestions.forEach(q => {
            const counts = countValues(q.id);
            html += `<h4>${q.label}</h4>`;
            counts.forEach(([option, count]) => {
                const pct = ((count / surveys.length) * 100).toFixed(1);
                html += `<div class="stat-item"><span class="stat-label">${option}</span><span class="stat-fill"></span><span class="stat-value">${count} (${pct}%)</span></div>`;
            });
            html += '<br>';
        });
        html += '</div>';

        // Process Descriptive (Top 5)
        html += '<div class="report-section"><h3>Mais Citados (Espontânea/Descritiva)</h3>';
        textQuestions.forEach(q => {
            const counts = countText(q.id);
            html += `<h4>${q.label}</h4>`;
            if (counts.length === 0) html += '<p>Sem respostas.</p>';
            counts.forEach(([text, count]) => {
                html += `<div class="stat-item"><span class="stat-label">${text}</span><span class="stat-fill"></span><span class="stat-value">${count}</span></div>`;
            });
            html += '<br>';
        });
        html += '</div>';

        // Process Voting
        html += '<div class="report-section"><h3>Intenção de Voto (Estimulada)</h3>';
        voteQuestions.forEach(q => {
            const counts = countValues(q.id);
            html += `<h4>${q.label}</h4>`;
            counts.forEach(([option, count]) => {
                const pct = ((count / surveys.length) * 100).toFixed(1);
                html += `<div class="stat-item"><span class="stat-label">${option}</span><span class="stat-fill"></span><span class="stat-value">${count} (${pct}%)</span></div>`;
            });
            html += '<br>';
        });
        html += '</div>';

        reportContainer.innerHTML = html;
        reportContainer.classList.remove('hidden');

        // Scroll to report
        reportContainer.scrollIntoView({ behavior: 'smooth' });

        // Show PDF button
        const pdfBtn = document.getElementById('pdf-btn');
        pdfBtn.classList.remove('hidden');
        pdfBtn.onclick = downloadPDF;
    }

    function downloadPDF() {
        const element = document.getElementById('report-container');

        // Options to fix blank page issue
        const opt = {
            margin: [10, 10, 10, 10], // top, left, bottom, right
            filename: `relatorio_paulista_${new Date().toISOString().slice(0, 10)}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: {
                scale: 2,
                scrollY: 0, // Critical for avoiding blank sections if scrolled
                useCORS: true,
                logging: true
            },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        // Generate PDF
        html2pdf().set(opt).from(element).save().then(() => {
            console.log('PDF gerado com sucesso.');
        }).catch(err => {
            console.error('Erro ao gerar PDF:', err);
            alert('Erro ao gerar PDF. Tente novamente.');
        });
    }
});
