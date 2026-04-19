// A simple converter for Indian numbering system.
const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function convertLessThanThousand(n: number): string {
    if (n === 0) return '';
    
    let result = '';
    
    if (n >= 100) {
        result += ones[Math.floor(n / 100)] + ' Hundred ';
        n %= 100;
    }
    
    if (n >= 20) {
        result += tens[Math.floor(n / 10)] + ' ';
        n %= 10;
    } else if (n >= 10) {
        return result + teens[n - 10];
    }
    
    if (n > 0) {
        result += ones[n] + ' ';
    }
    
    return result.trim();
}

export function numberToWords(num: number): string {
    if (num === 0) return 'Zero';
    if (num > 999999999) return 'Number too large';

    let result = '';
    
    if (num >= 10000000) {
        result += convertLessThanThousand(Math.floor(num / 10000000)) + ' Crore ';
        num %= 10000000;
    }
    
    if (num >= 100000) {
        result += convertLessThanThousand(Math.floor(num / 100000)) + ' Lakh ';
        num %= 100000;
    }
    
    if (num >= 1000) {
        result += convertLessThanThousand(Math.floor(num / 1000)) + ' Thousand ';
        num %= 1000;
    }
    
    result += convertLessThanThousand(num);
    
    return result.replace(/\s+/g, ' ').trim();
}
