//MeteoWind_IoT_Pro_Gen2 periodic payload decoder 2026 QUADRA

function decodeUplink(input) {
    var bytes = input.bytes;
    
    var c1 = 0.675;
    var c2 = 0.00065;

    var pos = 0;
    var bindata = "";

    var ConvertBase = function (num) {
        return {
            from : function (baseFrom) {
                return {
                    to : function (baseTo) {
                        return parseInt(num, baseFrom).toString(baseTo);
                    }
                };
            }
        };
    };

    function pad(num) {
        var s = "0000000" + num;
        return s.slice(-8);
    }

    ConvertBase.dec2bin = function (num) {
        return pad(ConvertBase(num).from(10).to(2));
    };

    ConvertBase.bin2dec = function (num) {
        return ConvertBase(num).from(2).to(10);
    };

    function data2bits(data) {
        var binary = "";
        for(var i=0; i<data.length; i++) {
            binary += ConvertBase.dec2bin(data[i]);
        }
        return binary;
    }

    function bitShift(bits) {
        var num = ConvertBase.bin2dec(bindata.substr(pos, bits));
        pos += bits;
        return Number(num);
    }

    function precisionRound(number, precision) {
        var factor = Math.pow(10, precision);
        return Math.round(number * factor) / factor;
    }
    
    function batteryIndicator(index, battery_bit, min_value=3.3) {
        var remainder = index % 5;
	 
	if ( remainder > 4)
        {
          return 0;
        }
        	
        var result = remainder < 5 ? remainder * 0.2 + min_value : remainder * 0.2 + min_value - 1;
        
        var rounded = Math.round(result * 10) / 10;
        return battery_bit === 1 ? `> ${rounded} V` : ` -- `;
    }    

    bindata = data2bits(bytes);

    var index = precisionRound(bitShift(8), 1);

    var battery_bit = bitShift(1);
    var battery = batteryIndicator(index, battery_bit);

    var hz_avg = precisionRound(bitShift(12)*0.02, 2);
    var wind_ave = hz_avg > 0 ? precisionRound( ( -c2*(hz_avg * hz_avg ) ) + ( c1 * hz_avg ) + 0.2, 2) : 0;

    var hz_3sgust = hz_avg + precisionRound(bitShift(9)*0.1, 2);
    var wind_3sgust = hz_3sgust > 0 ? precisionRound( ( -c2*(hz_3sgust * hz_3sgust ) ) + (c1 * hz_3sgust) + 0.2, 2) : 0;

    var hz_1sgust = hz_3sgust + precisionRound(bitShift(8)*0.1, 2);
    var wind_1sgust = hz_1sgust > 0 ? precisionRound( ( -c2*(hz_1sgust * hz_1sgust ) ) + (c1 * hz_1sgust) + 0.2, 2) : 0;

    var hz_3smin = precisionRound(bitShift(9)*0.1, 2);
    var wind_3smin = hz_3smin > 0 ? precisionRound(-c2*(hz_3smin * hz_3smin ) + (c1 * hz_3smin) + 0.2, 2) : 0;

    var hz_stdev = precisionRound(bitShift(8)*0.1, 2);

    var deg_1s_avg = precisionRound(bitShift(9)*1, 1);
    var deg_1s_gust = precisionRound(bitShift(9)*1, 1);
    var deg_1s_stdev = precisionRound(bitShift(8)*1, 1);
    
    var deg_ccw_min = precisionRound(bitShift(9)*1, 1);
    var deg_ccw_max = precisionRound(bitShift(9)*1, 1);

    var gust_time = precisionRound(bitShift(7)*5, 1);
    var alarm_sent = precisionRound(bitShift(1)*1, 1);

    var decoded = {
	"00A_device" : "MeteoWind IoT Pro Gen2",
        "index": index,
        "battery_bit": battery_bit,
        "battery_indicator": battery,
        "wind_ave_ms": wind_ave,
        "wind_3s_gust_ms": wind_3sgust,
        "wind_1s_gust_ms": wind_1sgust,
        "wind_3s_min_ms": wind_3smin,
        "wind_stdev": hz_stdev,
        "dir_ave_deg": deg_1s_avg,
        "dir_1s_gust_deg": deg_1s_gust,
        "dir_1s_stdev": deg_1s_stdev,
	"dir_ccw_min": deg_ccw_min,
	"dir_cw_max": deg_ccw_max,
        "gust_time": gust_time,
        "alarm_sent": alarm_sent,
    };

    return {
        data: decoded
    };
}

