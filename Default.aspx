<%@ Page Language="C#" AutoEventWireup="true" CodeBehind="Default.aspx.cs" Inherits="WebAppCA.Default" %>

<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">

<html xmlns="http://www.w3.org/1999/xhtml">
<head runat="server">
    <title></title>
</head>
<body>
    <form id="form1" runat="server">
    <div>
        <table>
            <tr>
                <td colspan="2">
                    <img src="CA.aspx" alt="Cellular Automata" />
                </td>
            </tr>
            <tr>
                <td>
                    <asp:Label ID="Label1" runat="server" Text="Rules (select a Rule to modify it):" />
                    <br />
                    <asp:ListBox runat="server" ID="RulesList" Width="90px" Height="140px" 
                        AutoPostBack="True" onselectedindexchanged="RulesList_SelectedIndexChanged" />
                </td>
                <td>
                    <table style="border-style: groove">
                        <tr>
                            <td>
                                <asp:Label ID="Label2" runat="server" Text="New value for middle cell: " />
                                <asp:TextBox runat="server" ID="CellValueText" Width="50px" />
                            </td>
                        </tr>
                        <tr>
                            <td>
                                <asp:Button runat="server" ID="EditButton" Text="Edit Rule" onclick="EditButton_Click" />
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
            <tr>
                <td colspan="2">
                    <asp:Button runat="server" ID="GoButton" Text="Generate CA" 
                        onclick="GoButton_Click" />
                </td>
            </tr>
        </table>
    </div>
    </form>
</body>
</html>
